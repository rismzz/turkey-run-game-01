// Gobble Dash — Turkey Escape: tuning constants. One clear job: every
// number the game balances on lives here, so tuning never means hunting
// through logic.
export const CFG = {
  viewW: 1280,
  viewH: 720,
  groundY: 612,
  gravity: 2600,
  // Turkey motion
  jumpVelocity: -1050,
  dashVelocity: 620,
  dashSeconds: 0.22,
  dashCooldown: 1.4,
  runSpeed: 300, // world scroll speed (px/s) at stage 1
  speedPerStage: 55,
  maxSpeed: 560,
  // Escape goal: reach the forest gate at this distance (metres).
  escapeDistance: 1500,
  scorePerMetre: 2,
  scorePerCorn: 50,
  scorePerHide: 75,
  comboWindow: 3.0,
  comboMax: 5,
  // Lives: the farmer catches up a little on every hit; 3 hits = dinner.
  livesMax: 3,
  farmerStartGap: 210,
  farmerCatchUp: 95,
  invulnerableSeconds: 1.6,
  // Spawning: gap between obstacle waves shrinks as the run speeds up.
  spawnGapMin: 260,
  spawnGapMax: 520,
  // Collision tolerances (pixels, forgiving on purpose: a narrow escape is fair).
  turkeyW: 64,
  turkeyH: 56,
  hitShrink: 8,
  // Stages: farmyard, then the barn, then the kitchen — then the forest gate.
  stageNames: ['THE FARMYARD', 'THE BARN', 'THE KITCHEN', 'THE FOREST GATE'],
  stageDistance: 500,
  // Grade thresholds on final score.
  gradeS: 5200,
  gradeA: 3800,
  gradeB: 2400,
  gradeC: 1200,
};
