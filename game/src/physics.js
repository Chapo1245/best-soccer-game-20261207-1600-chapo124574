// physics.js — ball and player movement. Pure numbers, no rendering.
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.hypot(dx, dy); }
function len(x, y) { return Math.hypot(x, y); }

// Step the ball one frame (dt seconds). Friction, lift gravity, pitch bounds.
function physStepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Rolling friction: exponential decay toward rest.
  const fr = Math.pow(0.35, dt); // ~0.35x speed left after 1 s of rolling
  ball.vx *= fr; ball.vy *= fr;
  if (len(ball.vx, ball.vy) < 6) { ball.vx = 0; ball.vy = 0; }
  // Lift (z) arcs for lobs and powerful shots, then gravity pulls it back.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 260 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
  }
  ball.x = clamp(ball.x, 0, CFG.W);
  ball.y = clamp(ball.y, 0, CFG.H);
}

// Move a player toward (tx,ty) at speed, returns distance left.
function physMoveToward(p, tx, ty, speed, dt) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 1) return 0;
  const s = Math.min(speed * dt, d);
  p.x += ((tx - p.x) / d) * s;
  p.y += ((ty - p.y) / d) * s;
  p.faceX = (tx - p.x) / d; p.faceY = (ty - p.y) / d;
  return d - s;
}

// Dribble: keep the ball glued just ahead of the carrier.
// NOTE: faceX may legitimately be 0 (moving straight up/down), so the
// facing vector must be read directly — a `||` fallback would turn 0 into
// undefined and poison the ball with NaN.
function physDribble(carrier, ball) {
  let fx = carrier.faceX, fy = carrier.faceY;
  if (fx === 0 && fy === 0) { fx = carrier.attackDir; fy = 0; }
  const fl = Math.max(0.001, len(fx, fy));
  ball.x = carrier.x + (fx / fl) * 15;
  ball.y = carrier.y + (fy / fl) * 15;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
}

// Kick the ball from (x,y) toward (tx,ty) at speed, with optional lift.
function physKick(ball, tx, ty, speed, lift) {
  const d = Math.max(1, dist(ball.x, ball.y, tx, ty));
  ball.vx = ((tx - ball.x) / d) * speed;
  ball.vy = ((ty - ball.y) / d) * speed;
  if (lift) { ball.z = 1; ball.vz = lift; }
}

// Stamina zone of a player: 'FRESH' | 'WINDED' | 'SPENT'.
function staminaZone(p) {
  if (p.stamina > CFG.ZONE_FRESH) return 'FRESH';
  if (p.stamina > CFG.ZONE_WINDED) return 'WINDED';
  return 'SPENT';
}
function staminaSpeedMul(p) {
  const z = staminaZone(p);
  return z === 'FRESH' ? CFG.SPEED_FRESH : z === 'WINDED' ? CFG.SPEED_WINDED : CFG.SPEED_SPENT;
}
// Drain / recover stamina for one frame; drainMul comes from the team tactic.
function physStamina(p, sprinting, moving, dt, drainMul) {
  if (sprinting && moving) p.stamina -= CFG.STAMINA_SPRINT_DRAIN * drainMul * dt;
  else if (moving) p.stamina -= CFG.STAMINA_JOG_DRAIN * dt;
  else p.stamina += CFG.STAMINA_RECOVER * dt;
  p.stamina = clamp(p.stamina, 0, CFG.STAMINA_MAX);
}
