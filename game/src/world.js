// Gobble Dash — Turkey Escape: the world model. One clear job: the pure
// game rules — turkey motion, the chasing farmer, spawning, pickups,
// collisions, lives, stages and the escape — with no DOM and no canvas, so
// the headless simulator and the browser run the exact same code.
import { CFG } from './config.js';
import { makeRandom } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';
export const PHASE_PAUSED = 'paused';

export const KIND_CORN = 'corn';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_FEED = 'feed';

export const EVENT_HIT = 'hit';
export const EVENT_CORN = 'corn';
export const EVENT_HIDE = 'hide';
export const EVENT_STAGE = 'stage';
export const EVENT_OVER = 'over';
export const EVENT_ESCAPED = 'escaped';
export const EVENT_DASH = 'dash';

/** A fresh world for `seed`; call startRun before stepping. */
export function createWorld(seed) {
  return {
    seed,
    rng: makeRandom(seed),
    phase: PHASE_TITLE,
    time: 0,
    distance: 0, // metres run
    score: 0,
    lives: CFG.livesMax,
    stage: 0,
    best: 0,
    turkey: {
      x: 230, y: CFG.groundY, vy: 0, onGround: true, ducking: false,
      dashTime: 0, dashCooldown: 0, legPhase: 0, flap: 0,
    },
    farmer: { gap: CFG.farmerStartGap, stride: 0, spotted: false, searching: 0 },
    entities: [],
    particles: [],
    popups: [],
    events: [],
    stats: { corn: 0, feed: 0, hits: 0, hides: 0, dashes: 0, spawned: 0, nearMiss: 0 },
    invuln: 0,
    shake: 0,
    combo: 0,
    comboTimer: 0,
    spawnIn: 420,
    nextId: 1,
    overReason: '',
    escaped: false,
    grade: 'D',
    muted: false,
  };
}

export function stageFor(distance) {
  return Math.min(3, Math.floor(distance / CFG.stageDistance));
}

export function speedFor(stage) {
  return Math.min(CFG.maxSpeed, CFG.runSpeed + stage * CFG.speedPerStage);
}

export function gradeFor(score) {
  if (score >= CFG.gradeS) return 'S';
  if (score >= CFG.gradeA) return 'A';
  if (score >= CFG.gradeB) return 'B';
  if (score >= CFG.gradeC) return 'C';
  return 'D';
}

export function startRun(w) {
  const seed = w.seed;
  const muted = w.muted;
  const best = w.best;
  const fresh = createWorld(seed);
  fresh.muted = muted;
  fresh.best = best;
  Object.assign(w, fresh);
  w.phase = PHASE_PLAY;
}

function addPopup(w, x, y, text, color) {
  w.popups.push({ x, y, text, color: color || '#fff3c4', life: 1.1, max: 1.1 });
  if (w.popups.length > 12) w.popups.shift();
}

function burst(w, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = w.rng.range(0, Math.PI * 2);
    const v = w.rng.range(speed * 0.4, speed);
    w.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: w.rng.range(0.35, 0.8), max: 0.8, color, size: w.rng.range(3, 7),
    });
  }
  if (w.particles.length > 220) w.particles.splice(0, w.particles.length - 220);
}

function spawnWave(w) {
  const stage = w.stage;
  const rng = w.rng;
  const x = CFG.viewW + 60;
  const roll = rng.next();
  // Corn trails are the safe reward; hazards scale with the stage.
  if (roll < 0.30) {
    const n = rng.int(3, 5);
    const yBase = rng.next() < 0.5 ? CFG.groundY - 30 : CFG.groundY - 170;
    for (let i = 0; i < n; i++) {
      w.entities.push({ id: w.nextId++, kind: KIND_CORN, x: x + i * 46, y: yBase, w: 30, h: 34, bob: rng.range(0, 6.28), passed: false });
    }
  } else if (roll < 0.48) {
    // Oven: a hot box on the ground — jump it.
    w.entities.push({ id: w.nextId++, kind: KIND_OVEN, x, y: CFG.groundY - 74, w: 76, h: 74, flame: rng.range(0, 6.28), passed: false });
    if (rng.next() < 0.5) {
      w.entities.push({ id: w.nextId++, kind: KIND_CORN, x: x + 130, y: CFG.groundY - 170, w: 30, h: 34, bob: 0, passed: false });
    }
  } else if (roll < 0.66) {
    // Carving knife: hangs from a hook with its blade tip well above the
    // ground — duck under it (jumping into it hurts).
    w.entities.push({ id: w.nextId++, kind: KIND_KNIFE, x, y: CFG.groundY - 170, w: 26, h: 140, swing: rng.range(0, 6.28), passed: false });
  } else if (roll < 0.80) {
    // Fence + haystack: jump the fence, duck behind the hay to hide.
    w.entities.push({ id: w.nextId++, kind: KIND_FENCE, x, y: CFG.groundY - 58, w: 70, h: 58, passed: false });
    w.entities.push({ id: w.nextId++, kind: KIND_HAY, x: x + 120, y: CFG.groundY - 66, w: 92, h: 66, passed: false });
  } else {
    // Kitchen stage: oven + knife together, plus a feed sack bonus.
    w.entities.push({ id: w.nextId++, kind: KIND_OVEN, x, y: CFG.groundY - 74, w: 76, h: 74, flame: 0, passed: false });
    w.entities.push({ id: w.nextId++, kind: KIND_KNIFE, x: x + 190, y: CFG.groundY - 170, w: 26, h: 140, swing: 0, passed: false });
    w.entities.push({ id: w.nextId++, kind: KIND_FEED, x: x + 330, y: CFG.groundY - 40, w: 40, h: 40, bob: 0, passed: false });
  }
  if (stage >= 2 && rng.next() < 0.35) {
    // Late stages double up: a second knife trailing the wave.
    w.entities.push({ id: w.nextId++, kind: KIND_KNIFE, x: x + rng.range(220, 320), y: CFG.groundY - 170, w: 26, h: 140, swing: rng.range(0, 6.28), passed: false });
  }
  w.stats.spawned++;
}

function hitTurkey(w, kind) {
  if (w.invuln > 0 || w.phase !== PHASE_PLAY) return;
  w.lives--;
  w.stats.hits++;
  w.combo = 0;
  w.comboTimer = 0;
  w.invuln = CFG.invulnerableSeconds;
  w.shake = 14;
  w.farmer.gap = Math.max(0, w.farmer.gap - CFG.farmerCatchUp);
  w.farmer.spotted = true;
  const t = w.turkey;
  burst(w, t.x + 32, t.y - 30, '#ffb703', 18, 260);
  burst(w, t.x + 32, t.y - 30, '#ffffff', 10, 180);
  addPopup(w, t.x, t.y - 90, kind === KIND_OVEN ? 'TOO HOT!' : kind === KIND_KNIFE ? 'SLICED!' : 'OUCH!', '#ff6b6b');
  w.events.push(EVENT_HIT);
  if (w.lives <= 0 || w.farmer.gap <= 0) endRun(w, 'caught');
}

function endRun(w, reason) {
  if (w.phase !== PHASE_PLAY) return;
  w.phase = PHASE_OVER;
  w.escaped = reason === 'escaped';
  w.overReason = w.escaped ? 'ESCAPED!' : 'CAUGHT!';
  w.grade = gradeFor(Math.floor(w.score));
  if (Math.floor(w.score) > w.best) w.best = Math.floor(w.score);
  w.events.push(w.escaped ? EVENT_ESCAPED : EVENT_OVER);
  const t = w.turkey;
  if (w.escaped) {
    burst(w, t.x + 32, t.y - 60, '#ffd60a', 40, 320);
    burst(w, t.x + 32, t.y - 60, '#80ed99', 24, 240);
  } else {
    burst(w, t.x + 32, t.y - 30, '#8d99ae', 22, 200);
  }
}

function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

/**
 * Advance the world by `dt` seconds. `input` is {left,right,up,down,dash}
 * held keys; `sfx` is an optional sound hook ({play(name)}) or null.
 * Returns nothing; read w.events (cleared each call) for what happened.
 */
export function step(w, dt, input, sfx) {
  w.events = [];
  if (w.phase !== PHASE_PLAY) return;
  const t = w.turkey;
  const speed = speedFor(w.stage);
  w.time += dt;

  // --- Turkey motion: run, jump, duck, dash ---
  const wantDash = input.dash && t.dashCooldown <= 0 && t.onGround;
  if (wantDash) {
    t.dashTime = CFG.dashSeconds;
    t.dashCooldown = CFG.dashCooldown;
    w.stats.dashes++;
    w.events.push(EVENT_DASH);
    burst(w, t.x, t.y - 20, '#ffe8a3', 8, 140);
    if (sfx) sfx.play('dash');
  }
  if (t.dashTime > 0) t.dashTime -= dt;
  if (t.dashCooldown > 0) t.dashCooldown -= dt;
  if (input.up && t.onGround) {
    t.vy = CFG.jumpVelocity;
    t.onGround = false;
    t.flap = 1;
    if (sfx) sfx.play('jump');
  }
  t.ducking = !!input.down && t.onGround;
  // Small left/right nudges so the player can steer into corn or away from knives.
  if (input.left) t.x = Math.max(60, t.x - 190 * dt);
  if (input.right) t.x = Math.min(420, t.x + 190 * dt);
  if (!t.onGround) {
    t.vy += CFG.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= CFG.groundY) { t.y = CFG.groundY; t.vy = 0; t.onGround = true; }
  }
  t.legPhase += dt * (t.dashTime > 0 ? 26 : 16);
  if (t.flap > 0) t.flap = Math.max(0, t.flap - dt * 2.2);

  // --- Distance, score, stage ---
  const runSpeed = speed + (t.dashTime > 0 ? CFG.dashVelocity : 0);
  const metres = (runSpeed * dt) / 14;
  w.distance += metres;
  w.score += metres * CFG.scorePerMetre;
  const newStage = stageFor(w.distance);
  if (newStage !== w.stage) {
    w.stage = newStage;
    w.events.push(EVENT_STAGE);
    addPopup(w, t.x + 40, t.y - 120, CFG.stageNames[w.stage], '#ffd60a');
    if (sfx) sfx.play('stage');
  }
  if (w.comboTimer > 0) {
    w.comboTimer -= dt;
    if (w.comboTimer <= 0) w.combo = 0;
  }
  if (w.distance >= CFG.escapeDistance) {
    endRun(w, 'escaped');
    return;
  }

  // --- Farmer: closes in on hits, drifts back when the turkey runs clean ---
  const f = w.farmer;
  f.stride += dt * (9 + w.stage * 2);
  if (w.invuln <= 0) f.gap = Math.min(CFG.farmerStartGap + 60, f.gap + 14 * dt);
  if (f.searching > 0) f.searching -= dt;
  f.spotted = w.invuln > 0;

  // --- Spawning ---
  w.spawnIn -= runSpeed * dt;
  if (w.spawnIn <= 0) {
    spawnWave(w);
    w.spawnIn = w.rng.range(CFG.spawnGapMin, CFG.spawnGapMax) * (1 - w.stage * 0.08);
  }

  // --- Entities: scroll, bob, collide ---
  const tw = CFG.turkeyW;
  const th = t.ducking ? 34 : CFG.turkeyH;
  const tx = t.x + CFG.hitShrink;
  const ty = t.y - th + CFG.hitShrink;
  for (const e of w.entities) {
    e.x -= runSpeed * dt;
    if (e.kind === KIND_CORN || e.kind === KIND_FEED) e.bob += dt * 5;
    if (e.kind === KIND_KNIFE) e.swing += dt * 3.2;
    if (e.kind === KIND_OVEN) e.flame += dt * 9;
    if (!e.passed && e.x + e.w < t.x) {
      e.passed = true;
      if (e.kind === KIND_OVEN || e.kind === KIND_KNIFE || e.kind === KIND_FENCE) {
        // Cleared it clean: a near-miss bonus keeps narrow escapes rewarding.
        w.score += 15;
        w.stats.nearMiss++;
        addPopup(w, t.x + 20, t.y - 80, '+15 CLOSE!', '#80ed99');
      }
    }
    if (e.x + e.w < -80) continue;
    if (e.kind === KIND_CORN || e.kind === KIND_FEED) {
      const bobY = Math.sin(e.bob) * 6;
      if (overlaps(tx, ty, tw - 2 * CFG.hitShrink, th - CFG.hitShrink, e.x, e.y + bobY, e.w, e.h)) {
        e.x = -9999; // collected
        w.combo = Math.min(CFG.comboMax, w.combo + 1);
        w.comboTimer = CFG.comboWindow;
        const pts = (e.kind === KIND_FEED ? 150 : CFG.scorePerCorn) * (1 + 0.2 * (w.combo - 1));
        w.score += pts;
        if (e.kind === KIND_CORN) w.stats.corn++; else w.stats.feed++;
        addPopup(w, e.x + 10, e.y - 14, `+${Math.round(pts)}${w.combo > 1 ? ` x${w.combo}` : ''}`, '#ffd60a');
        burst(w, e.x + 15, e.y + 15, '#ffd60a', 8, 160);
        w.events.push(EVENT_CORN);
        if (sfx) sfx.play('corn');
      }
      continue;
    }
    if (e.kind === KIND_HAY) {
      // Ducking behind the haystack hides the turkey: the farmer loses the trail.
      if (t.ducking && overlaps(tx, ty, tw, th, e.x - 10, e.y, e.w + 20, e.h) && w.invuln <= 0) {
        if (!e.hiddenUsed) {
          e.hiddenUsed = true;
          w.stats.hides++;
          w.score += CFG.scorePerHide;
          f.gap = Math.min(CFG.farmerStartGap + 60, f.gap + 70);
          f.searching = 2.5;
          addPopup(w, e.x + 20, e.y - 20, `HIDDEN! +${CFG.scorePerHide}`, '#80ed99');
          w.events.push(EVENT_HIDE);
          if (sfx) sfx.play('hide');
        }
      }
      continue;
    }
    // Hazards: oven, knife, fence.
    const shrink = e.kind === KIND_KNIFE ? 6 : 4;
    if (overlaps(tx, ty, tw - 2 * CFG.hitShrink, th - CFG.hitShrink, e.x + shrink, e.y + shrink, e.w - 2 * shrink, e.h - 2 * shrink)) {
      e.x = -9999; // spent
      hitTurkey(w, e.kind);
      if (sfx && w.phase === PHASE_PLAY) sfx.play('hit');
      if (w.phase !== PHASE_PLAY) return;
    }
  }
  w.entities = w.entities.filter((e) => e.x > -120);

  // --- Cosmetics: particles, popups, shake, invulnerability ---
  for (const p of w.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 500 * dt;
    p.life -= dt;
  }
  w.particles = w.particles.filter((p) => p.life > 0);
  for (const p of w.popups) {
    p.y -= 34 * dt;
    p.life -= dt;
  }
  w.popups = w.popups.filter((p) => p.life > 0);
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 40);
  if (w.invuln > 0) w.invuln -= dt;

  // The farmer finally grabs the turkey if the gap ever closes.
  if (f.gap <= 0 && w.phase === PHASE_PLAY) endRun(w, 'caught');
}
