'use strict';
const a=require('node:assert/strict');
require('../docs/motion-lab.js');const {cases,end,sample,span}=global.SchoolMotionLab;
const near=(x,y)=>a.ok(Math.abs(x-y)<1e-8, x+' != '+y);
function check(i,t,x,v,phase,f){const p=sample(cases[i],t);near(p.x,x);near(p.v,v);a.equal(p.phase,phase);a.equal(p.force,f);}
check(0,0,0,-6,1,4);check(0,3,-9,0,1,4);check(0,5,-5,4,1,4);
check(1,2,-6,-3,1,0);check(1,4,-12,-3,1,0);
check(2,2,4,0,1,-8);check(2,3,3,-2,2,4);check(2,5,1,0,2,4);
for(const c of cases){const [lo,hi]=span(c);for(let t=0;t<=end(c);t+=.125){const s=sample(c,t);a.ok(s.x>lo&&s.x<hi)}a.equal(Math.sign(sample(c,end(c)).v),c.outcome);a.deepEqual(sample(c,-10),sample(c,0));a.deepEqual(sample(c,100),sample(c,end(c)));}
console.log('PASS 3 independent signed-velocity experiments, phase boundary, continuous extrema and endpoint predictions');
