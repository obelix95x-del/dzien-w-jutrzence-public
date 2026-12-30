#!/usr/bin/env python3
"""Create a reproducible offline preview from a clean Git checkout."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE_PATHS = ('dist', 'build_offline.py', 'package.json', 'package-lock.json', 'scripts/release-package.py')
NAV_GENERATOR = 'scripts/bake-navigation.cjs'
# Once generated navigation becomes part of dist, include its deterministic
# producer and verify the checked-in graph before packaging.
if (ROOT / 'dist/navigation-baked.js').is_file():
    SOURCE_PATHS += (NAV_GENERATOR,)


def git(*args):
    return subprocess.check_output(('git', '-C', str(ROOT), *args), text=True).strip()


def clean_revision():
    status = git('status', '--porcelain=v1', '--untracked-files=all', '--', *SOURCE_PATHS)
    if status:
        raise ValueError('Source paths must be clean; commit your changes before packaging.')
    revision = git('rev-parse', 'HEAD')
    if not re.fullmatch(r'[0-9a-f]{40,64}', revision):
        raise ValueError('Unknown Git revision')
    return revision


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def source_manifest():
    paths = [ROOT / p for p in SOURCE_PATHS[1:]]
    entries = list((ROOT / 'dist').rglob('*'))
    paths.extend(p for p in entries if p.is_file())
    if any(p.is_symlink() for p in paths + entries):
        raise ValueError('Symlinked source is not supported in release packaging')
    actual = {p.relative_to(ROOT).as_posix() for p in paths}
    tracked = set(git('ls-files', '-z', '--', *SOURCE_PATHS).strip('\0').split('\0'))
    if actual != tracked:
        raise ValueError('Release source includes missing or untracked inputs')
    return {name: digest(ROOT / name) for name in sorted(actual)}


def package(destination):
    revision = clean_revision()
    before = source_manifest()
    if NAV_GENERATOR in SOURCE_PATHS:
        subprocess.run(('node', str(ROOT / NAV_GENERATOR), '--check'), check=True, cwd=ROOT)
    version = json.loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']
    if not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', version):
        raise ValueError('Expected numeric package version')
    destination = destination.resolve()
    if destination.exists() or ROOT / 'dist' in destination.parents or destination == ROOT / 'dist':
        raise ValueError('Choose a new output directory outside dist/')
    name = f'Jutrzenka-3D-{version}.html'
    with tempfile.TemporaryDirectory(prefix='.jutrzenka-release-', dir=destination.parent) as tmp:
        work = Path(tmp)
        bundle = work / 'preview'
        bundle.mkdir()
        html = bundle / name
        repeat = work / 'repeat.html'
        for path in (html, repeat):
            subprocess.run((sys.executable, str(ROOT / 'build_offline.py'), '--output', str(path)), check=True, cwd=ROOT)
        content_hash = digest(html)
        if html.read_bytes() != repeat.read_bytes():
            raise ValueError('Offline builds differ')
        if clean_revision() != revision or source_manifest() != before:
            raise ValueError('Source changed during packaging')
        manifest = {
            'format': 1,
            'packageVersion': version,
            'sourceCommit': revision,
            'preview': {'file': name, 'bytes': html.stat().st_size, 'sha256': content_hash},
            'sources': before,
        }
        artifacts = [html]
        # The upstream room designer is already an independent standalone HTML;
        # preserve its exact source bytes as a companion, not linked to the
        # main game save/DOM and not inserted into the one-file game bundle.
        designer_source = ROOT / 'dist/projektant.html'
        if designer_source.is_file():
            designer = bundle / f'Jutrzenka-Projektant-{version}.html'
            designer.write_bytes(designer_source.read_bytes())
            if digest(designer) != before['dist/projektant.html']:
                raise ValueError('Designer changed during packaging')
            manifest['designer'] = {'file': designer.name, 'bytes': designer.stat().st_size, 'sha256': digest(designer)}
            artifacts.append(designer)
        manifest_path = bundle / 'manifest.json'
        manifest_path.write_text(json.dumps(manifest, sort_keys=True, indent=2, ensure_ascii=False)+'\n', encoding='utf-8')
        artifacts.append(manifest_path)
        (bundle / 'SHA256SUMS').write_text(''.join(f'{digest(path)}  {path.name}\n' for path in artifacts), encoding='ascii')
        # Temporary directory is on the output filesystem; rename only if the
        # target is still absent. The intended target is a new CI artifact.
        if destination.exists():
            raise ValueError('Output appeared during packaging')
        bundle.rename(destination)
    print(f'{name} | {content_hash} | Git {revision}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    try:
        package(args.output)
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        parser.exit(1, f'Release package failed: {error}\n')


if __name__ == '__main__':
    main()
