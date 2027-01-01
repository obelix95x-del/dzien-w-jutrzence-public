/* V49 compact finale control color states: actual browser hover regression. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const d=path.resolve(process.argv[2]||path.join(__dirname,'../docs'));
const css=fs.readFileSync(path.join(d,'newyear-party.css'),'utf8'),html=fs.readFileSync(path.join(d,'index.html'),'utf8');
const stylesheet=html.search(/href="style\.css(?:\?[^"]*)?"/),finale=html.search(/href="newyear-party\.css(?:\?[^"]*)?"/);
A(stylesheet>=0&&finale>stylesheet,'finale palette follows global button palette');
function lum(rgb){const components=rgb.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return components[0]*.2126+components[1]*.7152+components[2]*.0722;}
function ratio(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
const result={};for(const state of ['hover','active']){
 const selectors=[`.party-finale-views button:${state}:enabled`,`.party-celebration-card button.party-celebration-dismiss:${state}:enabled`];
 const target=selectors.join(','); const match=css.split(target+'{');A.equal(match.length,2,'one unambiguous enabled-state rule for both controls');
 const body=match[1].split('}')[0];const fg=body.match(/(?:^|;)color:(#[0-9a-f]{6})(?:;|$)/i)?.[1],bg=body.match(/(?:^|;)background:(#[0-9a-f]{6})(?:;|$)/i)?.[1];
 A.ok(fg&&bg,'both text and background explicit in interaction state');const c=ratio(fg,bg);A(c>=4.5,`WCAG AA minimum contrast in ${state}: ${c}`);result[state]=+c.toFixed(2);
}
A(/\.party-finale-views button:focus-visible\{[^}]*outline:2px solid/.test(css),'keyboard focus retained');
A(css.includes('@media(pointer:coarse){.party-cheer-overlay:not(.in-party-dialog) .party-celebration-card{pointer-events:auto;touch-action:pan-y;overscroll-behavior:contain}.party-cheer-overlay:not(.in-party-dialog) .party-celebration-dismiss{min-height:44px}}'),'touch scrolling and dismiss size retained');
console.log('PASS finale view/dismiss enabled hover and active color contrast',result);
