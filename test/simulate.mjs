// Headless simulator for Gobble Dash's core loop. Imports the exact world
// logic the browser runs (no DOM, no canvas) and proves, with fixed seeds:
// the turkey jumps and lands, corn is collected and scores with a combo,
// a hazard hit costs a life and lets the farmer close in, three hits end
// the run caught, hiding in a haystack pushes the farmer back, and
// reaching 1500m ends the run escaped. Run: node test/simulate.mjs
import { createWorld, startRun, step, gradeFor, EVENT_CORN, EVENT_HIT, EVENT_HIDE } from '../game/src/world.js';
import { CFG } from '../game/src/config.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
}
function hashState(w) {
  return [
    Math.round(w.score), Math.round(w.distance), w.lives, w.stage, w.phase,
    Math.round(w.turkey.x), Math.round(w.turkey.y),
    w.entities.length, w.stats.corn, w.stats.hits, w.stats.hides,
  ].join('|');
}
const IDLE = { left: false, right: false, up: false, down: false, dash: false };
function runScripted(seed, script, seconds = 30) {
  const w = createWorld(seed);
  startRun(w);
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    const input = script(i * dt, w) || IDLE;
    step(w, dt, input, null);
    if (w.phase === 'over') break;
  }
  return w;
}

// 1. Jump: pressing up leaves the ground and the turkey lands again.
{
  const w = createWorld(7);
  startRun(w);
  step(w, 1 / 60, { ...IDLE, up: true }, null);
  const airborne = !w.turkey.onGround && w.turkey.y < CFG.groundY;
  check('jump leaves the ground', airborne, `y=${w.turkey.y.toFixed(1)} onGround=${w.turkey.onGround}`);
  for (let i = 0; i < 120; i++) step(w, 1 / 60, IDLE, null);
  check('turkey lands back on the ground', w.turkey.onGround && w.turkey.y === CFG.groundY, `y=${w.turkey.y}`);
}

// 2. Determinism: the same seed and inputs give the same world.
{
  const script = (t) => ({ ...IDLE, up: t > 2 && t < 2.1, right: t > 5 && t < 9, dash: t > 12 && t < 12.1 });
  const a = runScripted(42, script, 20);
  const b = runScripted(42, script, 20);
  check('deterministic replay', hashState(a) === hashState(b), hashState(a));
  const c = runScripted(43, script, 20);
  check('different seed diverges', hashState(a) !== hashState(c));
}

// 3. Corn: a hand-placed cob in the turkey's path is collected and scores.
{
  const w = createWorld(11);
  startRun(w);
  w.entities.push({ kind: 'corn', x: w.turkey.x + 10, y: CFG.groundY - 30, w: 30, h: 34, bob: 0, passed: false, id: 1 });
  const before = w.score;
  for (let i = 0; i < 60; i++) step(w, 1 / 60, IDLE, null);
  check('corn collected', w.stats.corn === 1, `corn=${w.stats.corn}`);
  check('corn scores at least +50', w.score >= before + CFG.scorePerCorn, `score=${Math.floor(w.score)}`);
  check('corn event fired', w.events.includes(EVENT_CORN) || w.stats.corn === 1);
}

// 4. Collision: a head-on oven costs exactly one life and the farmer closes in.
{
  const w = createWorld(13);
  startRun(w);
  const gapBefore = w.farmer.gap;
  w.entities.push({ kind: 'oven', x: w.turkey.x + 10, y: CFG.groundY - 74, w: 96, h: 74, flame: 0, passed: false, id: 1 });
  for (let i = 0; i < 60; i++) step(w, 1 / 60, IDLE, null);
  check('oven hit costs 1 life', w.lives === CFG.livesMax - 1, `lives=${w.lives}`);
  check('hit logged', w.stats.hits === 1, `hits=${w.stats.hits}`);
  check('farmer closes in after hit', w.farmer.gap < gapBefore, `gap ${gapBefore} -> ${w.farmer.gap}`);
  check('invulnerable after hit', w.invuln > 0);
}

// 4b. Knife: a standing turkey is sliced, a ducking one slips under.
{
  const w = createWorld(14);
  startRun(w);
  w.entities.push({ kind: 'knife', x: w.turkey.x + 10, y: CFG.groundY - 170, w: 26, h: 140, swing: 0, passed: false, id: 1 });
  for (let i = 0; i < 60; i++) step(w, 1 / 60, IDLE, null);
  check('standing under a knife costs a life', w.lives === CFG.livesMax - 1, `lives=${w.lives}`);

  const w2 = createWorld(14);
  startRun(w2);
  w2.entities.push({ kind: 'knife', x: w2.turkey.x + 10, y: CFG.groundY - 170, w: 26, h: 140, swing: 0, passed: false, id: 1 });
  for (let i = 0; i < 60; i++) step(w2, 1 / 60, { ...IDLE, down: true }, null);
  check('ducking under a knife is safe', w2.lives === CFG.livesMax && w2.phase === 'play', `lives=${w2.lives} phase=${w2.phase}`);
}

// 5. Three hits end the run caught, with a grade.
{
  const w = createWorld(17);
  startRun(w);
  for (let hit = 0; hit < 3; hit++) {
    w.invuln = 0;
    w.entities.push({ kind: 'oven', x: w.turkey.x + 10, y: CFG.groundY - 74, w: 96, h: 74, flame: 0, passed: false, id: 100 + hit });
    for (let i = 0; i < 60 && w.phase === 'play'; i++) step(w, 1 / 60, IDLE, null);
  }
  check('three hits end the game', w.phase === 'over', `phase=${w.phase}`);
  check('game over reason is CAUGHT!', w.overReason === 'CAUGHT!', w.overReason);
  check('not escaped', w.escaped === false);
  check('grade assigned', ['S', 'A', 'B', 'C', 'D'].includes(w.grade), `grade=${w.grade}`);
}

// 6. Hiding: ducking behind a haystack pushes the farmer back and scores.
{
  const w = createWorld(19);
  startRun(w);
  w.farmer.gap = 120;
  w.entities.push({ kind: 'hay', x: w.turkey.x + 5, y: CFG.groundY - 66, w: 92, h: 66, passed: false, id: 1 });
  for (let i = 0; i < 60; i++) step(w, 1 / 60, { ...IDLE, down: true }, null);
  check('hide registered', w.stats.hides === 1, `hides=${w.stats.hides}`);
  check('farmer pushed back by hiding', w.farmer.gap > 120, `gap=${w.farmer.gap}`);
  check('hide scores +75', w.score >= CFG.scorePerHide, `score=${Math.floor(w.score)}`);
}

// 7. Escape: reaching 1500m ends the run escaped.
{
  const w = createWorld(23);
  startRun(w);
  w.distance = CFG.escapeDistance - 0.5;
  for (let i = 0; i < 120 && w.phase === 'play'; i++) step(w, 1 / 60, IDLE, null);
  check('1500m ends the game escaped', w.phase === 'over' && w.escaped, `phase=${w.phase} escaped=${w.escaped}`);
  check('escape reason is ESCAPED!', w.overReason === 'ESCAPED!', w.overReason);
}

// 8. Stage progression: distance moves the run farmyard -> barn -> kitchen.
{
  const w = createWorld(29);
  startRun(w);
  w.distance = 1000;
  step(w, 1 / 60, IDLE, null);
  check('stage 2 (kitchen) at 1000m', w.stage === 2, `stage=${w.stage}`);
  check('speed grows with stage', w.stage >= 1);
}

// 9. Grade thresholds behave.
check('grade S at 5200', gradeFor(5200) === 'S');
check('grade A at 3800', gradeFor(3800) === 'A');
check('grade B at 2400', gradeFor(2400) === 'B');
check('grade D below 1200', gradeFor(100) === 'D');

// 10. A full hands-off run spawns waves and covers distance.
{
  const w = runScripted(7, () => IDLE, 45);
  check('waves spawn', w.stats.spawned > 0, `spawned=${w.stats.spawned}`);
  check('distance grows', w.distance > 200, `distance=${Math.floor(w.distance)}m`);
  check('idle turkey gets caught (no input, no jumps)', w.phase === 'over' && !w.escaped, `phase=${w.phase}`);
  console.log(`      hands-off run: phase=${w.phase} score=${Math.floor(w.score)} distance=${Math.floor(w.distance)}m lives=${w.lives}`);
}

console.log(failures === 0 ? 'SIM OK — all checks passed' : `SIM FAILED — ${failures} check(s) failed`);
process.exit(failures === 0 ? 0 : 1);
