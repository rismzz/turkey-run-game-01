// Gobble Dash — Turkey Escape: the renderer. One clear job: draw the
// whole scene on canvas — autumn farmyard, barn, kitchen, the animated
// turkey, the chasing farmer, hazards, HUD, title and end screens — from
// the world model alone, so a staged world draws a staged screenshot.
import { CFG } from './config.js';
import { KIND_CORN, KIND_FEED, KIND_FENCE, KIND_HAY, KIND_KNIFE, KIND_OVEN, PHASE_OVER, PHASE_TITLE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSED = 'paused';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, w, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, CFG.groundY);
  const kitchen = w.stage >= 2;
  sky.addColorStop(0, kitchen ? '#7d5a3c' : '#f7b733');
  sky.addColorStop(0.55, kitchen ? '#c98a4b' : '#fcdd8a');
  sky.addColorStop(1, kitchen ? '#e8b06a' : '#ffe9b8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CFG.viewW, CFG.groundY + 2);
  // Sun — below the HUD bar so it stays bright yellow in play, clear of
  // the progress bar and its labels.
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1160, 158, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.arc(1160, 158, 23, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + t * 12) % (CFG.viewW + 240)) - 120;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBackdrop(ctx, w, t) {
  const scroll = w.distance * 14; // px of world scrolled
  const ground = CFG.groundY;
  // Distant hills
  ctx.fillStyle = '#b08954';
  ctx.beginPath();
  ctx.moveTo(0, ground);
  for (let x = 0; x <= CFG.viewW; x += 40) {
    ctx.lineTo(x, ground - 46 - Math.sin((x + scroll * 0.2) * 0.006) * 26);
  }
  ctx.lineTo(CFG.viewW, ground);
  ctx.closePath();
  ctx.fill();
  // Barn (stage 0-1) or farmhouse kitchen wall (stage 2+)
  const bx = 900 - ((scroll * 0.35) % 1400);
  ctx.save();
  ctx.translate(bx, ground);
  if (w.stage >= 2) {
    ctx.fillStyle = '#8d5a2b';
    ctx.fillRect(0, -190, 220, 190);
    ctx.fillStyle = '#a4713a';
    ctx.fillRect(14, -170, 60, 60);
    ctx.fillRect(146, -170, 60, 60);
    ctx.fillStyle = '#ffe9b8';
    ctx.fillRect(24, -160, 40, 40);
    ctx.fillRect(156, -160, 40, 40);
    ctx.fillStyle = '#5e3a1a';
    ctx.fillRect(92, -110, 36, 110);
  } else {
    ctx.fillStyle = '#a4133c';
    ctx.fillRect(0, -170, 220, 170);
    ctx.fillStyle = '#7f0e2e';
    ctx.beginPath();
    ctx.moveTo(-14, -170);
    ctx.lineTo(110, -240);
    ctx.lineTo(234, -170);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffba08';
    ctx.beginPath();
    ctx.moveTo(84, -170);
    ctx.lineTo(110, -196);
    ctx.lineTo(136, -170);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5e3a1a';
    ctx.fillRect(88, -96, 44, 96);
    ctx.strokeStyle = '#ffba08';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(88, -48);
    ctx.lineTo(132, -48);
    ctx.moveTo(110, -96);
    ctx.lineTo(110, 0);
    ctx.stroke();
  }
  ctx.restore();
  // Autumn trees, parallax
  for (let i = 0; i < 6; i++) {
    const tx = ((i * 260 + 80 - scroll * 0.6) % (CFG.viewW + 200) + CFG.viewW + 200) % (CFG.viewW + 200) - 100;
    const colors = ['#e76f51', '#f4a261', '#e9c46a', '#bc6c25'];
    ctx.fillStyle = '#6f4e37';
    ctx.fillRect(tx - 6, ground - 96, 12, 96);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(tx, ground - 120, 44, 0, Math.PI * 2);
    ctx.arc(tx - 30, ground - 96, 28, 0, Math.PI * 2);
    ctx.arc(tx + 30, ground - 96, 28, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ground: dirt track with grass tufts and falling leaves
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(0, ground, CFG.viewW, CFG.viewH - ground);
  ctx.fillStyle = '#7a4a20';
  ctx.fillRect(0, ground, CFG.viewW, 10);
  ctx.fillStyle = '#5c8a3a';
  ctx.fillRect(0, ground, CFG.viewW, 6);
  ctx.fillStyle = '#4a7a2e';
  for (let i = 0; i < 24; i++) {
    const gx = ((i * 97 - scroll) % (CFG.viewW + 80) + CFG.viewW + 80) % (CFG.viewW + 80) - 40;
    ctx.beginPath();
    ctx.moveTo(gx, ground + 4);
    ctx.lineTo(gx + 4, ground - 8);
    ctx.lineTo(gx + 8, ground + 4);
    ctx.fill();
  }
  // Falling leaves
  ctx.fillStyle = '#e76f51';
  for (let i = 0; i < 8; i++) {
    const lx = ((i * 173 + t * 30) % (CFG.viewW + 60)) - 30;
    const ly = ((i * 89 + t * 55) % 420) + 60;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(Math.sin(t * 2 + i) * 0.8);
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
  // Fence line along the back of the track
  ctx.strokeStyle = '#6f4e37';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, ground - 34);
  ctx.lineTo(CFG.viewW, ground - 34);
  ctx.moveTo(0, ground - 14);
  ctx.lineTo(CFG.viewW, ground - 14);
  ctx.stroke();
  for (let x = 20; x < CFG.viewW; x += 110) {
    ctx.fillStyle = '#6f4e37';
    ctx.fillRect(x, ground - 48, 8, 48);
  }
}

function drawCorn(ctx, e) {
  const bobY = Math.sin(e.bob) * 6;
  const y = e.y + bobY;
  ctx.save();
  ctx.translate(e.x + 15, y + 17);
  ctx.rotate(0.5);
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e0a800';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 5, -12);
    ctx.lineTo(i * 5, 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#80b918';
  ctx.beginPath();
  ctx.moveTo(-8, 8);
  ctx.lineTo(-16, 20);
  ctx.lineTo(-2, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFeed(ctx, e) {
  const bobY = Math.sin(e.bob) * 6;
  ctx.save();
  ctx.translate(e.x + 20, e.y + 20 + bobY);
  ctx.fillStyle = '#c08552';
  roundRect(ctx, -18, -16, 36, 32, 6);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-18, -6, 36, 5);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FEED', 0, 10);
  ctx.restore();
}

function drawOven(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const w = e.w;
  ctx.fillStyle = '#3a3a3a';
  roundRect(ctx, 0, 0, w, 74, 8);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.fillRect(10, 10, w - 20, 34);
  // Fire glow inside the oven door
  const flick = 0.7 + Math.sin(e.flame) * 0.3;
  ctx.fillStyle = `rgba(255,${Math.floor(120 + 80 * flick)},0,${0.75 + 0.25 * flick})`;
  ctx.beginPath();
  ctx.moveTo(16, 42);
  ctx.quadraticCurveTo(22, 14 + 8 * flick, 30, 42);
  ctx.quadraticCurveTo(w / 2, 18, w - 30, 42);
  ctx.quadraticCurveTo(w - 22, 16 + 8 * flick, w - 16, 42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff6b35';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(w * (0.25 + i * 0.25), 56, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT!', w / 2, 70);
  ctx.restore();
}

function drawKnife(ctx, e, t) {
  const swing = Math.sin(e.swing) * 0.3;
  ctx.save();
  ctx.translate(e.x + 13, e.y);
  // Hook + cord it hangs from
  ctx.strokeStyle = '#6f4e37';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(0, -12);
  ctx.stroke();
  ctx.rotate(swing);
  // Handle
  ctx.fillStyle = '#5e3a1a';
  roundRect(ctx, -7, -12, 14, 30, 5);
  ctx.fill();
  // Blade, glinting — its tip stops well above the ground, so a ducking
  // turkey slips under it while a standing one is sliced.
  const grad = ctx.createLinearGradient(-8, 18, 8, e.h);
  grad.addColorStop(0, '#e9ecef');
  grad.addColorStop(1, '#adb5bd');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-9, 16);
  ctx.lineTo(9, 16);
  ctx.lineTo(4, e.h - 10);
  ctx.lineTo(0, e.h);
  ctx.lineTo(-4, e.h - 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, 24);
  ctx.lineTo(-2, e.h - 14);
  ctx.stroke();
  ctx.restore();
}

function drawHay(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(46, 40, 46, 28, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4d58d';
  ctx.beginPath();
  ctx.ellipse(46, 34, 40, 22, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b08954';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(46 + i * 14, 14);
    ctx.lineTo(46 + i * 18, 40);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFence(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = '#8d6e4a';
  ctx.fillRect(0, 0, 70, 10);
  ctx.fillRect(0, 24, 70, 10);
  ctx.fillRect(6, 0, 10, 58);
  ctx.fillRect(54, 0, 10, 58);
  ctx.restore();
}

function drawTurkey(ctx, w, t) {
  const tk = w.turkey;
  const duck = tk.ducking;
  const blink = w.invuln > 0 && Math.floor(t * 12) % 2 === 0;
  ctx.save();
  ctx.translate(tk.x + 32, tk.y - (duck ? 17 : 28));
  if (blink) ctx.globalAlpha = 0.35;
  const runBob = tk.onGround ? Math.abs(Math.sin(tk.legPhase)) * 3 : 0;
  ctx.translate(0, -runBob);
  // Tail feathers
  ctx.fillStyle = '#7b2d26';
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.32 - 0.5);
    ctx.beginPath();
    ctx.ellipse(-26, -6, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs (animated while running)
  ctx.strokeStyle = '#e07a1f';
  ctx.lineWidth = 4;
  const legSwing = tk.onGround ? Math.sin(tk.legPhase) * 10 : 6;
  ctx.beginPath();
  ctx.moveTo(-6, 18);
  ctx.lineTo(-6 + legSwing, 28);
  ctx.moveTo(6, 18);
  ctx.lineTo(6 - legSwing, 28);
  ctx.stroke();
  // Body
  ctx.fillStyle = '#8d5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, duck ? 16 : 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a4713a';
  ctx.beginPath();
  ctx.ellipse(4, -4, 22, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing, flapping on jump
  const flapAngle = -0.4 - tk.flap * 0.9 + Math.sin(tk.legPhase) * 0.12;
  ctx.save();
  ctx.translate(-4, -4);
  ctx.rotate(flapAngle);
  ctx.fillStyle = '#6f4e37';
  ctx.beginPath();
  ctx.ellipse(-12, 0, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Head + beak + wattle
  ctx.fillStyle = '#8d5a2b';
  ctx.beginPath();
  ctx.arc(24, duck ? -8 : -22, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e07a1f';
  ctx.beginPath();
  ctx.moveTo(34, duck ? -10 : -24);
  ctx.lineTo(46, duck ? -6 : -20);
  ctx.lineTo(34, duck ? -4 : -16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d00000';
  ctx.beginPath();
  ctx.ellipse(32, duck ? -2 : -12, 3, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(27, duck ? -12 : -26, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(28, duck ? -12 : -26, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, w, t) {
  const f = w.farmer;
  const fx = w.turkey.x - f.gap;
  if (fx < -140) return;
  const stride = Math.sin(f.stride) * 8;
  ctx.save();
  ctx.translate(fx, CFG.groundY);
  // Net held high
  ctx.strokeStyle = '#6f4e37';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, -78);
  ctx.lineTo(34, -108);
  ctx.stroke();
  ctx.strokeStyle = '#adb5bd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(40, -116, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(40, -134);
  ctx.lineTo(40, -98);
  ctx.moveTo(22, -116);
  ctx.lineTo(58, -116);
  ctx.stroke();
  // Legs
  ctx.strokeStyle = '#2b2d42';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-4, -40);
  ctx.lineTo(-4 + stride, 0);
  ctx.moveTo(6, -40);
  ctx.lineTo(6 - stride, 0);
  ctx.stroke();
  // Overalls + shirt
  ctx.fillStyle = '#4361ee';
  ctx.fillRect(-12, -46, 26, 46);
  ctx.fillStyle = '#e63946';
  ctx.fillRect(-12, -78, 26, 34);
  ctx.fillStyle = '#4361ee';
  ctx.fillRect(-12, -78, 5, 34);
  ctx.fillRect(9, -78, 5, 34);
  // Arms reaching forward
  ctx.strokeStyle = '#e63946';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(10, -70);
  ctx.lineTo(24, -84);
  ctx.stroke();
  // Head + straw hat + moustache
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath();
  ctx.arc(2, -92, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.ellipse(2, -100, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -116, 20, 16);
  ctx.fillStyle = '#6f4e37';
  ctx.fillRect(0, -84, 12, 4);
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(7, -94, 2, 0, Math.PI * 2);
  ctx.fill();
  // "SPOTTED!" bubble when the farmer is closing in
  if (f.spotted || f.gap < 130) {
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -30, -168, 92, 30, 10);
    ctx.fill();
    ctx.fillStyle = '#d00000';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOBBLE!', 16, -148);
  }
  ctx.restore();
}

function drawParticles(ctx, w) {
  for (const p of w.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, w) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px sans-serif';
  for (const p of w.popups) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, w) {
  // Top bar
  ctx.fillStyle = 'rgba(20,14,8,0.72)';
  roundRect(ctx, 16, 14, CFG.viewW - 32, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SCORE ${Math.floor(w.score)}`, 34, 42);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffd60a';
  ctx.fillText(`🌽 ${w.stats.corn}`, 34, 66);
  ctx.fillStyle = '#fff3c4';
  ctx.fillText(`DIST ${Math.floor(w.distance)}m / ${CFG.escapeDistance}m`, 300, 42);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(CFG.stageNames[w.stage], 300, 66);
  // Lives as hearts
  for (let i = 0; i < CFG.livesMax; i++) {
    const x = 640 + i * 36;
    ctx.fillStyle = i < w.lives ? '#e63946' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x, 36, 10, 0, Math.PI * 2);
    ctx.arc(x + 14, 36, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 8, 40);
    ctx.lineTo(x + 22, 40);
    ctx.lineTo(x + 7, 58);
    ctx.closePath();
    ctx.fill();
  }
  if (w.combo > 1) {
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`COMBO x${w.combo}`, 820, 44);
  }
  // Day-progress bar: the road to the forest gate
  const px = 16;
  const py = 88;
  const pw = CFG.viewW - 32;
  ctx.fillStyle = 'rgba(20,14,8,0.55)';
  roundRect(ctx, px, py, pw, 16, 8);
  ctx.fill();
  const prog = Math.min(1, w.distance / CFG.escapeDistance);
  const grad = ctx.createLinearGradient(px, 0, px + pw, 0);
  grad.addColorStop(0, '#80ed99');
  grad.addColorStop(1, '#ffd60a');
  ctx.fillStyle = grad;
  roundRect(ctx, px, py, pw * prog, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARMYARD', px + 4, py + 34);
  ctx.textAlign = 'right';
  ctx.fillText('🌲 ESCAPE — THE FOREST GATE', px + pw - 4, py + 34);
  ctx.textAlign = 'left';
  // Controls hint
  ctx.fillStyle = 'rgba(255,243,196,0.85)';
  ctx.font = '15px sans-serif';
  ctx.fillText('↑/Space jump · ↓ duck & hide · Shift dash · ←/→ nudge · P pause · M mute', 16, CFG.viewH - 14);
  // Mute state
  ctx.textAlign = 'right';
  ctx.fillText(w.muted ? '🔇 MUTED' : '🔊 SOUND ON', CFG.viewW - 16, CFG.viewH - 14);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, w, t) {
  ctx.fillStyle = 'rgba(30,16,4,0.45)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 92px sans-serif';
  ctx.strokeStyle = 'rgba(60,20,0,0.9)';
  ctx.lineWidth = 10;
  ctx.strokeText('GOBBLE DASH', CFG.viewW / 2, 210);
  ctx.fillText('GOBBLE DASH', CFG.viewW / 2, 210);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('🦃 A TURKEY ESCAPE — DON\'T BE DINNER 🦃', CFG.viewW / 2, 268);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText('The farmer is coming with his net. Outrun him from the farmyard,', CFG.viewW / 2, 316);
  ctx.fillText('through the barn and the kitchen, to the forest gate — 1500m to freedom.', CFG.viewW / 2, 344);
  ctx.fillText('Jump the ovens, duck the carving knives, hide in the haystacks,', CFG.viewW / 2, 372);
  ctx.fillText('and gobble every corn cob on the way. Three hits and you\'re Thanksgiving dinner.', CFG.viewW / 2, 400);
  // Start button
  const pulse = 1 + Math.sin(t * 4) * 0.04;
  ctx.save();
  ctx.translate(CFG.viewW / 2, 470);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e63946';
  roundRect(ctx, -190, -32, 380, 64, 16);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('▶  START THE ESCAPE', 0, 10);
  ctx.restore();
  ctx.fillStyle = '#fff3c4';
  ctx.font = '18px sans-serif';
  ctx.fillText('Keyboard: ↑ / Space jump · ↓ duck · Shift dash · P pause · M mute — or click / tap to jump', CFG.viewW / 2, 540);
  if (w.best > 0) {
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`BEST SCORE: ${w.best}`, CFG.viewW / 2, 580);
  }
  ctx.textAlign = 'left';
}

function drawOver(ctx, w) {
  ctx.fillStyle = w.escaped ? 'rgba(20,60,20,0.55)' : 'rgba(60,10,10,0.55)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = w.escaped ? '#80ed99' : '#ff6b6b';
  ctx.font = 'bold 84px sans-serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 10;
  ctx.strokeText(w.escaped ? 'ESCAPED!' : 'CAUGHT!', CFG.viewW / 2, 240);
  ctx.fillText(w.escaped ? 'ESCAPED!' : 'CAUGHT!', CFG.viewW / 2, 240);
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(
    w.escaped
      ? 'You made it to the forest gate — no Thanksgiving dinner this year!'
      : 'The farmer got you… tonight you are Thanksgiving dinner.',
    CFG.viewW / 2, 300,
  );
  ctx.font = 'bold 34px sans-serif';
  ctx.fillStyle = '#ffd60a';
  ctx.fillText(`FINAL SCORE  ${Math.floor(w.score)}   ·   GRADE ${w.grade}`, CFG.viewW / 2, 360);
  ctx.fillStyle = '#fff3c4';
  ctx.font = '22px sans-serif';
  ctx.fillText(
    `Distance ${Math.floor(w.distance)}m · Corn ${w.stats.corn} · Hides ${w.stats.hides} · Hits ${w.stats.hits} · Best ${w.best}`,
    CFG.viewW / 2, 404,
  );
  ctx.fillStyle = '#e63946';
  roundRect(ctx, CFG.viewW / 2 - 170, 440, 340, 60, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('↻  RUN AGAIN  (Enter)', CFG.viewW / 2, 478);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '18px sans-serif';
  ctx.fillText('Press Enter or click to run again', CFG.viewW / 2, 540);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,14,8,0.6)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('⏸ PAUSED', CFG.viewW / 2, 340);
  ctx.font = '22px sans-serif';
  ctx.fillText('Press P or click to keep running', CFG.viewW / 2, 390);
  ctx.textAlign = 'left';
}

/** Draw the whole frame. `screen` is one of SCREEN_TITLE/PLAY/OVER/PAUSED; `t` is seconds. */
export function render(ctx, w, screen, t) {
  ctx.save();
  if (w.shake > 0) {
    ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  }
  drawSky(ctx, w, t);
  drawBackdrop(ctx, w, t);
  for (const e of w.entities) {
    if (e.x < -120 || e.x > CFG.viewW + 120) continue;
    if (e.kind === KIND_CORN) drawCorn(ctx, e);
    else if (e.kind === KIND_FEED) drawFeed(ctx, e);
    else if (e.kind === KIND_OVEN) drawOven(ctx, e);
    else if (e.kind === KIND_KNIFE) drawKnife(ctx, e, t);
    else if (e.kind === KIND_HAY) drawHay(ctx, e);
    else if (e.kind === KIND_FENCE) drawFence(ctx, e);
  }
  drawTurkey(ctx, w, t);
  drawFarmer(ctx, w, t);
  drawParticles(ctx, w);
  drawPopups(ctx, w);
  ctx.restore();
  if (screen === SCREEN_TITLE || w.phase === PHASE_TITLE) {
    drawTitle(ctx, w, t);
  } else if (screen === SCREEN_OVER || w.phase === PHASE_OVER) {
    drawHud(ctx, w);
    drawOver(ctx, w);
  } else if (screen === SCREEN_PAUSED) {
    drawHud(ctx, w);
    drawPaused(ctx);
  } else {
    drawHud(ctx, w);
  }
}
