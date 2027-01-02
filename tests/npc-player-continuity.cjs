/* Regression guard: actual fictional actors in browser module order must retain
   identity and finite, physically continuous poses through simulation transitions.
   No rendered assets, audio, browser/network services or saved game state needed. */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const DIST = path.resolve(process.argv[2] || path.join(__dirname, '../docs'));
global.window = global;
for (const file of ['faculty.js', 'world.js', 'concert-hall.js', 'concert-audience.js', 'newyear-concert.js', 'player.js']) require(path.join(DIST, file));
const world = SchoolWorld;
let interactive = true;
const event = { addEventListener() {}, removeEventListener() {} };
const doc = { ...event, hidden: false, getElementById: () => null,
  defaultView: { ...event, navigator: { getGamepads: () => [] }, performance: { now: () => 1000 }, matchMedia: () => ({ matches: false }) } };
const p = SchoolPlayer.create({ ...event, ownerDocument: doc }, world, { canInput: () => interactive });
const actors = p.npcs, initial = actors.slice(), source = world.npcs.slice();
const identities = initial.map(actor => actor.id);
assert.equal(actors.length, source.length);
assert.equal(new Set(identities).size, actors.length, 'Duplicate player actor ID');
assert.deepEqual(identities, source.map(actor => actor.id));
const physical = actor => world.physical ? world.physical(actor) : actor;
const snapshot = () => actors.map(actor => { const q = physical(actor); return [q.x, q.y, q.z]; });
const staticActors = initial.map((actor, i) => actor.stageOnly || actor.concertAudience ? i : -1).filter(i => i >= 0);
const staticPoses = snapshot();
const positionFields = ['x', 'y', 'z', 'yaw', 'stride', 'moveSpeed', 'turning', 'walkPhase', 'walkBlend'];
const zones = world.floorZones;
const zone = id => zones.find(q => q.id === id);
const maxSpeed = 1.21; let largestStep = 0, highestStep = 0, transitions = 0, frames = 0;
let previous = snapshot(), previousFloors = actors.map(actor => actor.floor);
const moveRates = [1 / 144, 1 / 60, 1 / 30, 1 / 15, .1];
function invariants(dt, frozen = false) {
  const now = snapshot();
  assert.equal(p.npcs, actors, 'Actor list replaced');
  assert.equal(actors.length, initial.length, 'Actor vanished from simulation');
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    assert.equal(a, initial[i], 'Actor reference replaced');
    assert.equal(a.id, identities[i], 'Actor identity changed');
    for (const key of positionFields) assert(Number.isFinite(a[key]), `Nonfinite actor ${a.id}.${key}`);
    const layer = zone(a.floor);
    assert(layer && a.x >= layer.minX - 1e-8 && a.x <= layer.maxX + 1e-8 && a.z >= layer.minZ - 1e-8 && a.z <= layer.maxZ + 1e-8, 'Wrong actor floor');
    const position = now[i];
    assert(position.every(Number.isFinite), 'Nonfinite physical pose');
    const planar = Math.hypot(position[0] - previous[i][0], position[2] - previous[i][2]);
    const height = Math.abs(position[1] - previous[i][1]);
    largestStep = Math.max(planar, largestStep); highestStep = Math.max(height, highestStep);
    assert(planar <= maxSpeed * dt + .001, 'Actor jumped between physical positions');
    // Stair slope is below 1.0; allow a small tolerance at sloped/level seam.
    assert(height <= maxSpeed * dt + .001, 'Actor jumped vertically');
    if (previousFloors[i] !== a.floor) {
      transitions++;
      if (world.stair?.stacked) assert(previousFloors[i] === 2 || a.floor === 2, 'Actor skipped the staircase');
    }
    if (frozen) assert.deepEqual(position, previous[i], 'Actor moved while the simulation was paused');
    if (staticActors.includes(i)) assert.deepEqual(position, staticPoses[i], 'Static cast moved');
    previousFloors[i] = a.floor;
  }
  previous = now;
  frames++;
}
function run(seconds, rates = moveRates, active = true) {
  for (let t = 0, frame = 0; t < seconds; frame++) {
    const dt = rates[frame % rates.length];
    p.update(dt, active);
    invariants(Math.min(dt, .1), !active || !interactive || doc.hidden);
    t += dt;
  }
}
function transition(fn) { fn(); invariants(0); }
function examineInteractionPoints() {
  for (const item of world.interactables) {
    const actor = actors.find(a => a.id === (item.npcId || item.id));
    if (!actor) continue;
    const pos = p.getInteractionPosition(item);
    assert(pos && pos.x === actor.x && pos.y === actor.y && pos.z === actor.z && pos.floor === actor.floor,
      'Interaction lost its moving actor');
  }
}
invariants(0);
run(65);
examineInteractionPoints();
const cross = world.npcs.flatMap(actor => Object.entries(actor.subjectRoutes || {}).map(([subject, points]) => ({ actor, subject, points })));
const crossSubject = cross.find(({ actor, points }) => zone(actor.floor) && !points.every(q => q.x >= zone(actor.floor).minX && q.x <= zone(actor.floor).maxX && q.z >= zone(actor.floor).minZ && q.z <= zone(actor.floor).maxZ))?.subject;
assert(crossSubject, 'Expected a lesson on another fictional floor');
transition(() => p.setTeachingSubject(crossSubject));
run(120);
examineInteractionPoints();
transition(() => p.setTeachingSubject(null));
run(15, moveRates, false);
interactive = false; run(2); interactive = true;
doc.hidden = true; run(2); doc.hidden = false;
transition(() => p.setPartyActive(true, 116));
run(105);
transition(() => p.setPartyActive(true, 132));
transition(() => p.setPartyDancing(false));
run(24);
transition(() => p.setPartyDancing(true));
transition(() => p.setPartyActive(false));
run(110);
examineInteractionPoints();
assert(transitions > 0, 'Regression coverage must actually cross a floor boundary');
p.dispose();
console.log(`PASS ${actors.length} actor identities (${staticActors.length} static), ${frames} frames, ${transitions} floor transitions; max position step ${largestStep.toFixed(4)} and height ${highestStep.toFixed(4)}. All simulation actor records stayed present and finite.`);
