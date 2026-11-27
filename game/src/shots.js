// Gobble Dash — Turkey Escape: staged screenshot scenes. One clear job:
// set a fresh world to a named scene (title, play, action, end) by playing
// the real rules forward with a simple autopilot, so each screenshot is
// what a short real game looks like and the same seed always gives it.
import { CFG } from './config.js';
import { PHASE_OVER, PHASE_PLAY, startRun, step } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;
const PLAY_SECONDS = 24;
const ACTION_SECONDS = 28;
const END_LIMIT_SECONDS = 600;

/**
 * Autopilot: jump the ovens and fences, duck under the hanging knives,
 * steer toward the nearest corn. `skill` 1 plays well; 0.3 is a hurried
 * player who gets caught.
 */
function autopilot(w, skill) {
  const t = w.turkey;
  const speed = CFG.runSpeed + w.stage * CFG.speedPerStage;
  let nearest = null;
  let nearestDist = Infinity;
  let cornX = null;
  for (const e of w.entities) {
    if (e.x < t.x - 40) continue;
    const d = e.x - t.x;
    if ((e.kind === 'corn' || e.kind === 'feed') && cornX === null) cornX = e.x;
    if (e.kind !== 'corn' && e.kind !== 'feed' && e.kind !== 'hay' && d < nearestDist) {
      nearestDist = d;
      nearest = e;
    }
  }
  const input = { left: false, right: false, up: false, down: false, dash: false };
  if (cornX !== null) {
    if (cornX > t.x + 60) input.right = true;
    else if (cornX < t.x - 10) input.left = true;
  }
  if (nearest && t.onGround) {
    // Jump late: the turkey is airborne ~0.68s, so it must still be in
    // the air when the oven arrives; ducking is instant, so it can start
    // a little earlier and is held until the knife has passed.
    const timeLeft = nearestDist / speed;
    if (nearest.kind === 'knife') {
      if (timeLeft < 0.7) input.down = true;
    } else if (timeLeft < 0.4) {
      input.up = true;
    }
    // No dash: dashing triples the scroll speed and breaks the jump timing
    // the pilot just computed — it is a player move, not a pilot move.
  }
  return input;
}

function runForward(w, seconds, skill, sfx) {
  const steps = Math.round(seconds / SAMPLE);
  for (let i = 0; i < steps; i++) {
    step(w, SAMPLE, autopilot(w, skill), sfx);
    if (w.phase === PHASE_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw and the
 * best score to show. Scenes: title | play | action | end.
 */
export function stageShot(name, world) {
  startRun(world);
  if (name === 'play') {
    runForward(world, PLAY_SECONDS, 1, null);
    return { screen: SCREEN_PLAY, best: world.best };
  }
  if (name === 'action') {
    runForward(world, ACTION_SECONDS, 1, null);
    // Force the drama for the cover-adjacent shot: farmer close, a hit just taken.
    if (world.phase === PHASE_PLAY) {
      world.farmer.gap = 84;
      world.farmer.spotted = true;
      world.invuln = 0.8;
      world.shake = 8;
    }
    return { screen: SCREEN_PLAY, best: world.best };
  }
  if (name === 'end') {
    runForward(world, END_LIMIT_SECONDS, 0.3, null);
    if (world.phase !== PHASE_OVER) {
      // The hurried pilot survived: end it by hand with three staged hits.
      for (let h = 0; h < 3 && world.phase === PHASE_PLAY; h++) {
        world.invuln = 0;
        world.entities.push({ kind: 'oven', x: world.turkey.x + 10, y: CFG.groundY - 74, w: 96, h: 74, flame: 0, passed: false, id: 900 + h });
        for (let i = 0; i < 30 && world.phase === PHASE_PLAY; i++) step(world, SAMPLE, { left: false, right: false, up: false, down: false, dash: false }, null);
      }
    }
    return { screen: SCREEN_OVER, best: world.best };
  }
  // title (default): a fresh world idling on the farmyard.
  world.phase = 'title';
  world.distance = 0;
  world.score = 0;
  for (let i = 0; i < 3; i++) {
    world.entities.push({ kind: 'corn', x: 560 + i * 46, y: CFG.groundY - 30, w: 30, h: 34, bob: i, passed: false, id: 700 + i });
  }
  world.entities.push({ kind: 'hay', x: 980, y: CFG.groundY - 66, w: 92, h: 66, passed: false, id: 710 });
  return { screen: SCREEN_TITLE, best: 0 };
}
