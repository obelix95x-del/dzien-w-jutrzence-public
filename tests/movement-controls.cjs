/* Input contract: an isolated clock, device and classroom for each scenario. */
'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
global.window = global;
require('../dist/player.js');

class Surface {
  constructor(tagName) {
    this.tagName = tagName; this.events = new Map(); this.children = [];
    this.style = {}; this.dataset = {};
  }
  addEventListener(type, cb) {
    if (!this.events.has(type)) this.events.set(type, new Set());
    this.events.get(type).add(cb);
  }
  removeEventListener(type, cb) { this.events.get(type)?.delete(cb); }
  send(type, props = {}) {
    const event = {target: this, preventDefault() { this.defaultPrevented = true; },
      stopPropagation() {}, cancelable: true, ...props};
    for (const cb of this.events.get(type) || []) cb(event);
    return event;
  }
  closest() { return this.tagName === 'BUTTON' ? this : null; }
  appendChild(el) { this.children.push(el); el.parentNode=this; }
  removeChild(el) { this.children.splice(this.children.indexOf(el),1); }
  querySelectorAll() { return []; }
  setAttribute(name,val) { this[name]=val; }
  getBoundingClientRect() { return {left:0,top:0,width:96,height:96}; }
}
const point = {kind:'lesson', id:'studio',x:0,z:10,radius:1.5};
function scene(colliders=[]) {
  return {spawn:{x:0,z:0,yaw:0}, colliders, npcs:[], interactables:[point],
    floorZones:[{id:0,minX:-12,maxX:12,minZ:-12,maxZ:12,y:0}]};
}
function rig(world = scene()) {
  const win=new Surface(),doc=new Surface(),canvas=new Surface('CANVAS'),pad=new Surface();
  const controller={id:'test', index:0, mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array(16).fill(0)};
  let time=0;
  Object.assign(win,{navigator:{getGamepads:()=>[controller]},performance:{now:()=>time}});
  Object.assign(doc,{defaultView:win,hidden:false,getElementById:()=>pad,createElement:n=>new Surface(n.toUpperCase())});
  canvas.ownerDocument=doc;
  const p=SchoolPlayer.create(canvas,world,{reducedMotion:true});
  const tick=(n=1,dt=1/60)=>{for(let i=0;i<n;i++){time+=dt*1000;p.update(dt,true);}};
  const key=(type,code,extra)=>win.send(type,{target:canvas,code,repeat:false,...extra});
  p.update(0,true);
  return {p,tick,win,doc,canvas,pad,controller,key};
}

test('keyboard walking speed is frame-rate independent; diagonal speed is bounded',()=>{
  function walk(fps,diagonal) {const r=rig();r.key('keydown','KeyW');if(diagonal)r.key('keydown','KeyD');
    r.tick(fps,1/fps);let d=Math.hypot(r.p.camera.x,r.p.camera.z);r.p.dispose();return d;}
  const at60=walk(60,false);
  for(const fps of [15,30,60,120]) {assert(Math.abs(walk(fps,false)-at60)<1e-8);assert(Math.abs(walk(fps,true)-at60)<1e-8);}
  assert(at60>3&&at60<3.45);
});
test('Space activates a focused HUD button normally; canvas Space jumps',()=>{
  const {p,key,tick}=rig();assert(!key('keydown','Space',{target:new Surface('BUTTON')}).defaultPrevented);
  tick();assert.equal(p.camera.y,1.65);
  assert(key('keydown','Space').defaultPrevented);tick();assert(p.camera.y>1.65);p.dispose();
});
test('lost off-control pointer release stops a thumbstick even without pointer capture',()=>{
  const {p,pad,tick,win}=rig();const stick=pad.children.find(el=>el.className==='school-thumbstick');
  stick.send('pointerdown',{pointerId:8,clientX:48,clientY:0});tick(15);assert(p.camera.z>.4);
  win.send('pointerup',{pointerId:8});tick(30);let z=p.camera.z;tick(8);assert.equal(p.camera.z,z);p.dispose();
});
test('touch sprint ignores a second finger and clears after off-control cancellation',()=>{
  const {p,pad,tick,win}=rig();const sprint=pad.children.find(el=>el.textContent==='Bieg'),stick=pad.children.find(el=>el.className==='school-thumbstick');
  stick.send('pointerdown',{pointerId:1,clientX:48,clientY:0});sprint.send('pointerdown',{pointerId:2});
  sprint.send('pointerdown',{pointerId:3});sprint.send('pointerup',{pointerId:3});tick(60);
  assert(p.camera.z>4.5);win.send('pointercancel',{pointerId:2});tick(30);let z=p.camera.z;tick(30);
  assert(Math.abs((p.camera.z-z)-3.45*.5)<.004);p.dispose();
});
test('a standard pad must return to neutral after focus loss, and held jump is edge-triggered',()=>{
  const {p,controller,tick,win}=rig();controller.axes[1]=-1;tick(10);assert(p.camera.z>0);
  win.send('blur');win.send('focus');let z=p.camera.z;tick(10);assert.equal(p.camera.z,z);
  controller.axes[1]=0;tick();controller.buttons[1]=1;tick(3);assert(p.camera.y>1.65);
  tick(55);assert.equal(p.camera.y,1.65);controller.buttons[1]=0;tick();controller.buttons[1]=1;tick(3);assert(p.camera.y>1.65);p.dispose();
});
test('direct guidance tracks an unobstructed target; a resting pad cannot steal keyboard guidance',()=>{
  const {p,key,tick,controller}=rig();assert(p.setNavigationTarget(point));
  const route=p.getRoute(point);assert.equal(route.length,1);assert(route.distance<10&&route.distance>=8.5);
  key('keydown','KeyG');tick(5);controller.axes[0]=.4;tick(5);assert.equal(p.getNavigationStatus().source,'keyboard');
  key('keyup','KeyG');controller.axes[0]=0;let z=p.camera.z;tick(3);assert.equal(p.camera.z,z);
  key('keydown','KeyG');for(let i=0;i<800&&p.getNavigationStatus().active;i++)tick();
  assert.equal(p.getNear(),point);assert.equal(p.getNavigationStatus().active,false);p.dispose();
});
test('guided route navigates a barrier, including after a manual detour; capsule never cuts a corner',()=>{
  const wall={x:0,z:5,w:6,d:.18}, {p,key,tick}=rig(scene([wall]));
  p.setNavigationTarget(point);assert(p.getRoute(point).length>=2);
  key('keydown','KeyG');tick(25);key('keyup','KeyG');key('keydown','KeyD');tick(35);key('keyup','KeyD');key('keydown','KeyG');
  for(let i=0;i<1500&&p.getNavigationStatus().active;i++){
    tick();const {x,z}=p.camera;const dist=Math.hypot(Math.max(0,Math.abs(x-wall.x)-wall.w/2),Math.max(0,Math.abs(z-wall.z)-wall.d/2));
    assert(dist>=.27-1e-6,'capsule overlapped wall');
  }
  assert.equal(p.getNear(),point);assert.equal(p.getNavigationStatus().active,false);p.dispose();
});
test('changing motion preference mid-jump immediately caps the camera; teleport cancels residual lift',()=>{
  const {p,tick}=rig();p.setReducedMotion(false);p.startJump();tick(18);
  assert(p.camera.y-1.65>.65);p.setReducedMotion(true);assert(p.camera.y-1.65<=.12+1e-8);
  assert(p.setRoom(0,2,0));assert.equal(p.camera.y,1.65);tick(60);assert.equal(p.camera.y,1.65);p.dispose();
});
test('mixed touch/gamepad: touch guide owns input until released; stick must return to neutral',()=>{
  const {p,tick,pad,win,controller}=rig();p.setNavigationTarget(point);
  const guide=pad.children.find(el=>el.className==='school-guide-wrap').children[0];
  guide.send('pointerdown',{pointerId:17,button:0});controller.axes[0]=1;tick(20);
  assert.equal(p.getNavigationStatus().source,'touch');assert(p.camera.z>.05);assert.equal(p.camera.x,0);
  win.send('pointerup',{pointerId:17});tick(15);assert.equal(p.getNavigationStatus().active,false);assert.equal(p.camera.x,0);
  controller.axes[0]=0;tick();controller.axes[0]=1;tick(20);assert(p.camera.x>.1);p.dispose();
});
test('touch control accessible names retain their visible labels in every guide state',()=>{
  const {p,pad,win}=rig();
  const sprint=pad.children.find(el=>el.className==='school-sprint-btn');
  const guide=pad.children.find(el=>el.className==='school-guide-wrap').children[0];
  const matches=el=>assert(el['aria-label'].startsWith(el.textContent),el.textContent+' missing from name');
  assert.equal(sprint.textContent,'Bieg');matches(sprint);
  p.setNavigationTarget(point);assert.equal(guide.textContent,'Prowadź');matches(guide);
  guide.send('pointerdown',{pointerId:19,button:0});assert.equal(guide.textContent,'Prowadzę…');matches(guide);
  win.send('pointerup',{pointerId:19});assert.equal(guide.textContent,'Prowadź');matches(guide);
  p.dispose();
});
test('touch crouch toggle has a visible accessible name, prevents jump/guide and preserves neutral pad rearm',()=>{
  const {p,pad,tick,controller,key}=rig();
  const crouch=pad.children.find(el=>el.className==='school-crouch-wrap').children[0];
  const jump=pad.children.find(el=>el.className==='school-jump-btn');
  const guide=pad.children.find(el=>el.className==='school-guide-wrap').children[0];
  p.setNavigationTarget(point);
  assert.equal(crouch.textContent,'Kucnij');assert(crouch['aria-label'].startsWith(crouch.textContent));
  crouch.send('click');tick();assert(p.isCrouched());assert.equal(crouch['aria-pressed'],'true');
  assert.equal(p.camera.y,1.65-.58);assert(guide.disabled);assert.equal(p.getRoute(point),null);
  jump.send('click');tick(10);assert.equal(p.camera.y,1.65-.58);
  key('keydown','KeyG');assert.equal(p.getNavigationStatus().active,false);
  controller.axes[1]=-1;tick(15);assert.equal(p.camera.z,0);
  crouch.send('click');tick();assert(!p.isCrouched());assert.equal(crouch['aria-pressed'],'false');assert(!guide.disabled);
  tick(15);assert.equal(p.camera.z,0,'held non-neutral pad must not take over');
  controller.axes[1]=0;tick();controller.axes[1]=-1;tick(20);assert(p.camera.z>.1);
  p.dispose();
});
test('free seating cannot cross a partition; seated movement locks and exact standing save/return survive pause',()=>{
  const chair={id:'chair-test',kind:'chair',x:0,z:0,yaw:0,w:.49,d:.47};
  const world=scene([{x:0,z:0,w:.49,d:.47},{x:0,z:.45,w:4,d:.10}]);
  world.spawn={x:0,z:-2};world.seats=[chair];
  const {p,key,tick,pad}=rig(world);
  assert(p.setRoom(0,.9,0));key('keydown','KeyF');
  assert.equal(p.getFreeSeat(),null,'cannot sit through another collider');
  assert(p.setRoom(0,-.8,0));const before=p.getPose();key('keydown','KeyF');assert.equal(p.getFreeSeat()?.id,'chair-test');
  assert.deepEqual(p.getPose(),before);assert.equal(p.camera.y,1.19);assert.equal(p.getNear().kind,'stand');
  p.setNavigationTarget(point);key('keydown','KeyG');assert(!p.getNavigationStatus().active);
  assert.equal(p.getNavigationStatus().targetId,point.id);assert.equal(p.getRoute(point),null);
  const crouch=pad.children.find(el=>el.className==='school-crouch-wrap').children[0];
  const jump=pad.children.find(el=>el.className==='school-jump-btn');
  const guide=pad.children.find(el=>el.className==='school-guide-wrap').children[0];
  assert(crouch.disabled&&jump.disabled&&guide.disabled);
  const seated={x:p.camera.x,z:p.camera.z};
  key('keydown','KeyW');key('keydown','ArrowRight');tick(30);
  assert.deepEqual({x:p.camera.x,z:p.camera.z},seated);assert.notEqual(p.camera.yaw,0);
  assert(!p.startJump());p.setActive(false);p.update(.1,false);assert(p.getFreeSeat());
  p.setActive(true);tick(10);assert.deepEqual(p.getPose(),before);
  const saved=JSON.parse(JSON.stringify(p.getPose()));
  const fresh=rig(world),restored=fresh.p.restorePose(saved);
  assert(restored.restored);assert.equal(restored.kind,'exact');assert.deepEqual(restored.pose,saved);
  assert.equal(fresh.p.getFreeSeat(),null);fresh.p.dispose();
  assert.equal(p.interact().kind,'stand');assert.equal(p.getFreeSeat(),null);assert.deepEqual(p.getPose(),before);
  assert(p.getNavigationStatus().available);assert(p.getRoute(point));assert(!crouch.disabled&&!jump.disabled&&!guide.disabled);
  p.dispose();
});
test('reduced motion snaps a crouch transition immediately and crouch prevents sprint/jump',()=>{
  const {p,key,tick}=rig();p.setReducedMotion(false);
  key('keydown','KeyC');tick(2);assert(p.camera.y<1.65&&p.camera.y>1.65-.58);
  p.setReducedMotion(true);assert.equal(p.camera.y,1.65-.58);assert(!p.startJump());
  key('keydown','KeyW');key('keydown','ShiftLeft');tick(60);
  assert(p.camera.z>1&&p.camera.z<1.7);
  key('keyup','KeyC');tick();assert.equal(p.camera.y,1.65);assert(!p.isCrouched());
  p.dispose();
});
