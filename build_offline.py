"""Build the standalone game from the same assets, in the same order as dist/index.html."""

import argparse
import hashlib
import os
import re
import tempfile
from html.parser import HTMLParser
from pathlib import Path


class Bundler(HTMLParser):
    """Edit only resource tags, preserving surrounding SVG, entities, and whitespace."""

    def __init__(self, base: Path, source: str):
        super().__init__(convert_charrefs=False)
        self.base = base.resolve()
        self.source = source
        self.lines = [0] + [m.end() for m in re.finditer(r"\n", source)]
        self.edits = []
        self.scripts = []
        self.assets = set()
        self.script_start = None
        self.body_end = None
        self.designer_start = None
        self.designer_seen = False
        self.multiplayer_start = None
        self.multiplayer_seen = False
        self.multiplayer_mode_seen = False

    def source_offset(self):
        line, column = self.getpos()
        return self.lines[line - 1] + column

    def asset(self, name, suffix):
        if not name or not re.fullmatch(r"(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_.-]+", name):
            raise ValueError(f"Expected a local relative asset, got {name!r}")
        path = (self.base / name).resolve()
        if path.suffix != suffix or self.base not in path.parents or path in self.assets:
            raise ValueError(f"Duplicate or invalid asset: {name}")
        self.assets.add(path)
        return path.read_text(encoding="utf-8")

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        offset = self.source_offset()
        end = offset + len(self.get_starttag_text())
        if tag == 'html' and 'data-multiplayer' in a:
            if self.multiplayer_mode_seen or a['data-multiplayer'] != 'public' or set(a) - {'lang', 'data-multiplayer', 'data-release'}:
                raise ValueError('Unexpected multiplayer mode in public entry')
            tag_text = self.get_starttag_text()
            private, n = re.subn(r'\bdata-multiplayer="public"', 'data-multiplayer="private"', tag_text)
            if n != 1:
                raise ValueError('Expected explicit public multiplayer mode')
            self.edits.append((offset, end, private))
            self.multiplayer_mode_seen = True
        elif tag == 'a' and a.get('id') == 'mp-public-url':
            if (self.multiplayer_seen or a.get('href') != 'https://obelix95x-del.github.io/dzien-w-jutrzence-public/'
                    or set(a) != {'id', 'class', 'href', 'target', 'rel'} or a['target'] != '_blank'
                    or set(a['rel'].split()) != {'noopener', 'noreferrer'}):
                raise ValueError('Unexpected public game link')
            self.multiplayer_seen = True
            self.multiplayer_start = offset
        elif tag == 'a' and a.get('id') == 'designer-link':
            if self.designer_seen or a.get('href') != 'projektant.html':
                raise ValueError('Unexpected designer companion link')
            self.designer_seen = True
            self.designer_start = offset
        elif tag == 'script':
            if set(a) != {'defer', 'src'} or self.script_start is not None:
                raise ValueError("Offline entry requires classic local <script defer src=...> tags")
            self.script_start = (offset, end)
            js = self.asset(a['src'], '.js')
            self.scripts.append('<script>\n' + re.sub(r'</(?=script\b)', r'<\\/', js, flags=re.I) + '\n</script>')
        elif tag == 'link' and (a.get('rel') or '').lower() == 'stylesheet':
            if set(a) != {'rel', 'href'}:
                raise ValueError('Unsupported stylesheet attributes; cannot inline faithfully')
            css = self.asset(a['href'], '.css')
            if re.search(r'</style\b|@import\b', css, re.I):
                raise ValueError('External imports or literal closing style tags cannot be inlined')
            for match in re.finditer(r'''url\(\s*['"]?([^'")\s]+)''', css, re.I):
                if not match[1].startswith(('#', 'data:')):
                    raise ValueError('External stylesheet resources are not supported')
            self.edits.append((offset, end, '<style>\n' + css + '\n</style>'))
        elif tag == 'base' or any(a.get(k) and not a[k].startswith(('#', 'data:'))
                                 for k in ('src', 'srcset', 'poster', 'href', 'xlink:href')):
            raise ValueError(f'Unsupported URL in <{tag}>; standalone must be self-contained')

    def handle_endtag(self, tag):
        at = self.source_offset()
        if tag == 'a' and self.multiplayer_start is not None:
            self.edits.append((self.multiplayer_start, self.source.index('>', at) + 1,
                '<p class="controls-note">Wspólny spacer jest dostępny wyłącznie w publicznej wersji gry.</p>'))
            self.multiplayer_start = None
        elif tag == 'a' and self.designer_start is not None:
            self.edits.append((self.designer_start, self.source.index('>', at) + 1,
                '<p class="controls-note">Projektant fikcyjnej sali jest dostępny jako osobny plik HTML.</p>'))
            self.designer_start = None
        elif tag == 'script':
            if self.script_start is None:
                raise ValueError('Unexpected closing script tag')
            start, end = self.script_start
            if self.source[end:at].strip():
                raise ValueError('Cannot inline a script with both src and content')
            self.edits.append((start, self.source.index('>', at) + 1, ''))
            self.script_start = None
        elif tag == 'body':
            if self.body_end is not None:
                raise ValueError('Multiple </body> tags')
            self.body_end = at

    def bundle(self):
        self.feed(self.source)
        self.close()
        if self.body_end is None or self.script_start is not None or self.designer_start is not None or self.multiplayer_start is not None or not self.scripts:
            raise ValueError('Invalid entry: missing </body> or deferred scripts')
        if self.multiplayer_seen != self.multiplayer_mode_seen:
            raise ValueError('Public mode and public link must be declared together')
        parts = []
        pos = 0
        self.edits.append((self.body_end, self.body_end, '\n'.join(self.scripts) + '\n'))
        for start, end, replacement in sorted(self.edits):
            parts.extend((self.source[pos:start], replacement))
            pos = end
        parts.append(self.source[pos:])
        return ''.join(parts).encode('utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--version', default='v33')
    parser.add_argument('--output', type=Path, help='Output HTML file (outside dist/)')
    args = parser.parse_args()
    if not re.fullmatch(r'v[0-9]+(?:[.-][0-9]+)?', args.version):
        parser.error('Use a version like v17.1 or v18')
    root = Path(__file__).resolve().parent
    base = root / 'dist'
    out = (args.output or root / f'Jutrzenka-Dzien-w-Jutrzence-3D-{args.version}.html').resolve()
    if out.suffix.lower() != '.html' or base in out.parents:
        parser.error('Choose an output .html outside dist/')
    temp = None
    try:
        data = Bundler(base, (base / 'index.html').read_text(encoding='utf-8')).bundle()
        with tempfile.NamedTemporaryFile(dir=out.parent, suffix='.tmp', delete=False) as handle:
            temp = Path(handle.name)
            handle.write(data)
        os.replace(temp, out)
    except (OSError, ValueError) as err:
        parser.exit(1, f'Build failed: {err}\n')
    finally:
        if temp is not None:
            temp.unlink(missing_ok=True)
    print(f'{out.name} | {len(data)} bytes | sha256 {hashlib.sha256(data).hexdigest()}')


if __name__ == '__main__':
    main()
