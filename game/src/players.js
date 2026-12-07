// players.js — player entities, formations, and AI steering.
// Roles: GK, DF, MF, FW. Formations are slots in (u,v) pitch fractions;
// u runs along the attack direction, v across the pitch.
const FORMATION = [
  { role: 'GK', u: 0.03, v: 0.50 },
  { role: 'DF', u: 0.26, v: 0.28 },
  { role: 'DF', u: 0.26, v: 0.72 },
  { role: 'MF', u: 0.50, v: 0.50 },
  { role: 'FW', u: 0.72, v: 0.50 },
];

function makePlayer(teamIdx, slotIdx, attackDir) {
  const f = FORMATION[slotIdx];
  return {
    team: teamIdx, slot: slotIdx, role: f.role,
    u: f.u, v: f.v, attackDir,
    x: 0, y: 0, faceX: attackDir, faceY: 0,
    stamina: 100, hasBall: false, controlled: false,
    num: slotIdx + 1, kickCooldown: 0,
  };
}

function makeTeam(teamIdx, attackDir) {
  const ps = [];
  for (let i = 0; i < CFG.TEAM_SIZE; i++) ps.push(makePlayer(teamIdx, i, attackDir));
  return ps;
}

// Place a team on the pitch for kickoff (or after a goal). attackDir +1 attacks right.
function placeTeam(team, attackDir, P) {
  for (const p of team) {
    const f = FORMATION[p.slot];
    const u = attackDir > 0 ? f.u : 1 - f.u;
    p.x = P.x + u * P.w;
    p.y = P.y + f.v * P.h;
    p.faceX = attackDir; p.faceY = 0;
    p.hasBall = false; p.controlled = false;
  }
}

// Home slot position, shifted toward the ball by the team's line height.
function homePos(p, ball, tactic, P) {
  const f = FORMATION[p.slot];
  const u = p.attackDir > 0 ? f.u : 1 - f.u;
  let x = P.x + u * P.w;
  const y = P.y + f.v * P.h;
  // Push the block up/down the pitch with the ball and the tactic's line.
  const ballU = clamp((ball.x - P.x) / P.w, 0, 1);
  const shift = (ballU - 0.5) * P.w * 0.35 * tactic.line;
  x += p.attackDir > 0 ? shift : -shift;
  if (p.role === 'GK') {
    // Goalkeeper tracks the ball laterally, hugging his line.
    const gx = p.attackDir > 0 ? P.x + 14 : P.x + P.w - 14;
    const gy = P.y + P.h / 2 + clamp(ball.y - (P.y + P.h / 2), -70, 70) * 0.45;
    return { x: gx, y: gy };
  }
  return { x: clamp(x, P.x + 12, P.x + P.w - 12), y };
}

// Nearest player of a team to a point.
function nearestPlayer(team, x, y) {
  let best = null, bd = 1e9;
  for (const p of team) { const d = dist(p.x, p.y, x, y); if (d < bd) { bd = d; best = p; } }
  return best;
}

// Open teammate: the one with the clearest lane (fewest opponents near the pass line).
function bestPassTarget(carrier, mates, foes) {
  let best = null, bestScore = -1e9;
  for (const m of mates) {
    if (m === carrier) continue;
    const d = dist(carrier.x, carrier.y, m.x, m.y);
    if (d < 30) continue;
    // Prefer forward passes and open lanes.
    const fwd = ((m.x - carrier.x) * carrier.attackDir) / Math.max(1, d);
    let block = 0;
    for (const f of foes) {
      const t = clamp(((f.x - carrier.x) * (m.x - carrier.x) + (f.y - carrier.y) * (m.y - carrier.y)) / Math.max(1, d * d), 0, 1);
      const px = carrier.x + (m.x - carrier.x) * t, py = carrier.y + (m.y - carrier.y) * t;
      if (dist(f.x, f.y, px, py) < 34) block++;
    }
    const score = fwd * 60 + (m.role === 'FW' ? 25 : 0) - block * 45 - d * 0.05;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

// Lead position for a through ball: ahead of the target along the attack.
function throughTargetPos(m) {
  return { x: m.x + m.attackDir * 90, y: m.y };
}

// AI decision for the ball carrier (AI team only): dribble, pass, or shoot.
function aiCarrierDecision(carrier, mates, foes, goal, dt) {
  const P = CFG.PITCH;
  const goalDist = dist(carrier.x, carrier.y, goal.x, goal.y);
  const nearestFoe = nearestPlayer(foes, carrier.x, carrier.y);
  const foeDist = nearestFoe ? dist(carrier.x, carrier.y, nearestFoe.x, nearestFoe.y) : 999;
  if (goalDist < 300 && Math.abs(carrier.y - (P.y + P.h / 2)) < 170) {
    return { action: 'shoot', power: clamp(1 - goalDist / 420, 0.45, 1) };
  }
  if (foeDist < 30) {
    const t = bestPassTarget(carrier, mates, foes);
    if (t) return { action: 'pass', target: t, type: 0 };
  }
  // Dribble up-field, steering around the nearest defender.
  let tx = carrier.x + carrier.attackDir * 120, ty = carrier.y;
  if (nearestFoe && foeDist < 90) {
    ty += (carrier.y < nearestFoe.y ? -1 : 1) * 70;
  }
  return { action: 'dribble', x: clamp(tx, P.x, P.x + P.w), y: clamp(ty, P.y, P.y + P.h) };
}
