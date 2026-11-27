// Gobble Dash — Turkey Escape: the entry point. One clear job: wire the
// canvas, input and audio to the world, run the frame loop, and render a
// deterministic staged scene when ?shot=title|play|action|end is given.
import { CFG } from './config.js';
import { PHASE_OVER, PHASE_PAUSED, PHASE_PLAY, PHASE_TITLE, createWorld, startRun, step } from './world.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(CFG.viewW * dpr);
  canvas.height = Math.round(CFG.viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7) || 7;

const world = createWorld(seed);
try {
  const saved = Number(window.localStorage.getItem('gobble-dash-best') || 0);
  if (Number.isFinite(saved) && saved > 0) world.best = saved;
} catch {
  // localStorage may be unavailable; the game plays on without a saved best.
}
const input = createInput(canvas);
const audio = createAudio();
let screen = SCREEN_TITLE;
let clock = 0;
let last = performance.now();

function saveBest() {
  try {
    window.localStorage.setItem('gobble-dash-best', String(world.best));
  } catch {
    // Ignore: best score is a nice-to-have.
  }
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

if (shotName) {
  // Staged screenshot mode: freeze the world at the staged scene and draw
  // it once with a fixed clock, so the same URL always renders the same frame.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  world.best = staged.best > world.best ? staged.best : world.best;
  clock = 3.7;
  render(ctx, world, screen, clock);
  window.__shotReady = true;
  announce(`Gobble Dash screenshot scene: ${shotName}`);
} else {
  announce('Gobble Dash: press Enter or click to start the escape.');
  audio.startMusic();
  requestAnimationFrame(frame);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += dt;
  const actions = input.takeActions();

  if (actions.mute) {
    world.muted = !world.muted;
    audio.setMuted(world.muted);
    if (!world.muted) audio.startMusic();
  }
  if (actions.pause && world.phase === PHASE_PLAY) {
    world.phase = PHASE_PAUSED;
    screen = SCREEN_PAUSED;
    announce('Paused.');
  } else if (actions.pause && world.phase === PHASE_PAUSED) {
    world.phase = PHASE_PLAY;
    screen = SCREEN_PLAY;
  }
  if (actions.start) {
    audio.unlock();
    if (world.phase === PHASE_TITLE || world.phase === PHASE_OVER) {
      startRun(world);
      screen = SCREEN_PLAY;
      audio.startMusic();
      announce('Run! Jump the ovens, duck the knives, grab the corn.');
    }
  }
  if (actions.jumpTap && world.phase === PHASE_PLAY) {
    input.keys.up = true;
    setTimeout(() => { input.keys.up = false; }, 120);
  }

  if (world.phase === PHASE_PLAY) {
    const before = world.phase;
    step(world, dt, input.keys, audio);
    if (world.phase === PHASE_OVER && before === PHASE_PLAY) {
      screen = SCREEN_OVER;
      saveBest();
      audio.stopMusic();
      if (world.escaped) audio.play('escaped');
      else audio.play('caught');
      announce(world.escaped ? 'Escaped! You made it to the forest gate.' : 'Caught! The farmer got you.');
    }
  }

  render(ctx, world, screen, clock);
  requestAnimationFrame(frame);
}
