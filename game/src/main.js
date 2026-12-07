// main.js — game loop, player control, AI, passing, shooting, phases.
// Human team is 0 (BIRU). AI controls team 1 (MERAH) and BIRU teammates;
// with ?auto=1 the AI also plays BIRU (attract/demo mode).
const G = {
  teams: [makeTeam(0, +1), makeTeam(1, -1)],
  ball: { x: 640, y: 384, vx: 0, vy: 0, z: 0, vz: 0, trail: [] },
  carrier: null, controlled: null, passTarget: null,
  match: makeMatch(),
  auto: false, shotCharge: 0, shotCharging: false,
  t: 0,
};

function goalPosFor(teamIdx) {
  const P = CFG.PITCH;
  const dir = G.teams[teamIdx][0].attackDir;
  return { x: dir > 0 ? P.x + P.w : P.x, y: P.y + P.h / 2 };
}

function setControlled(p) {
  if (G.controlled) G.controlled.controlled = false;
  G.controlled = p;
  if (p) p.controlled = true;
}

function pickControlled() {
  // Control the teammate nearest the ball (defending) or the carrier (attacking).
  if (G.carrier && G.carrier.team === 0) { setControlled(G.carrier); return; }
  const near = nearestPlayer(G.teams[0], G.ball.x, G.ball.y);
  setControlled(near);
}

function doPass(typeIdx) {
  const c = G.carrier;
  if (!c || c.team !== 0) return; // only the human carrier passes on keys
  const mates = G.teams[0], foes = G.teams[1];
  const type = CFG.PASS_TYPES[typeIdx];
  const target = bestPassTarget(c, mates, foes);
  if (!target) return;
  G.match.stats.passes[0]++;
  const tp = typeIdx === 1 ? throughTargetPos(target) : { x: target.x, y: target.y };
  physKick(G.ball, tp.x, tp.y, type.speed, typeIdx === 2 ? 150 : 0);
  G.match.lastTouch = 0;
  c.hasBall = false; G.carrier = null; G.passTarget = target;
  G.passTargetT = 0.9;
  sfxPass();
}

function doShoot(power) {
  const c = G.carrier;
  if (!c || c.team !== 0) return;
  const goal = goalPosFor(0);
  // Aim at the goal mouth: centre plus a mouse-height offset.
  const aimY = clamp(Input.mouse.y, goal.y - 60, goal.y + 60);
  const speed = CFG.SHOT_MIN_SPEED + (CFG.SHOT_MAX_SPEED - CFG.SHOT_MIN_SPEED) * clamp(power, 0, 1);
  physKick(G.ball, goal.x, aimY, speed, power > 0.6 ? 120 : 0);
  G.match.stats.shots[0]++;
  if (Math.abs(aimY - goal.y) < CFG.GOAL_MOUTH / 2) G.match.stats.onTarget[0]++;
  G.match.lastTouch = 0;
  c.hasBall = false; G.carrier = null;
  sfxKick(power);
}

function aiShoot(p, power) {
  const goal = goalPosFor(1);
  const aimY = goal.y + (Math.random() - 0.5) * 110;
  const speed = CFG.SHOT_MIN_SPEED + (CFG.SHOT_MAX_SPEED - CFG.SHOT_MIN_SPEED) * clamp(power, 0, 1);
  physKick(G.ball, goal.x, aimY, speed, power > 0.6 ? 120 : 0);
  G.match.stats.shots[1]++;
  if (Math.abs(aimY - goal.y) < CFG.GOAL_MOUTH / 2) G.match.stats.onTarget[1]++;
  G.match.lastTouch = 1;
  p.hasBall = false; G.carrier = null;
  sfxKick(power);
}

function aiPass(p, typeIdx) {
  const mates = G.teams[1], foes = G.teams[0];
  const type = CFG.PASS_TYPES[typeIdx];
  const target = bestPassTarget(p, mates, foes);
  if (!target) return false;
  G.match.stats.passes[1]++;
  const tp = typeIdx === 1 ? throughTargetPos(target) : { x: target.x, y: target.y };
  physKick(G.ball, tp.x, tp.y, type.speed, typeIdx === 2 ? 150 : 0);
  G.match.lastTouch = 1;
  p.hasBall = false; G.carrier = null; G.passTarget = target; G.passTargetT = 0.9;
  sfxPass();
  return true;
}

// One AI step for a single outfield player (both teams' off-ball players).
function stepAIPlayer(p, dt) {
  const m = G.match, P = CFG.PITCH;
  const tactic = CFG.TACTICS[p.team === 0 ? m.tacticIdx : m.oppTacticIdx];
  const myTeam = G.teams[p.team], foeTeam = G.teams[1 - p.team];
  const carrier = G.carrier;
  const myBall = carrier && carrier.team === p.team;
  let tx, ty, speed = CFG.AI_SPEED * staminaSpeedMul(p);

  if (p.role === 'GK') {
    const hp = homePos(p, G.ball, tactic, P);
    // Dive at a fast incoming shot.
    const ballSpeed = len(G.ball.vx, G.ball.vy);
    const towardGoal = (p.attackDir > 0 && G.ball.vx < -250) || (p.attackDir < 0 && G.ball.vx > 250);
    if (ballSpeed > 500 && towardGoal && dist(p.x, p.y, G.ball.x, G.ball.y) < 260) {
      tx = G.ball.x; ty = G.ball.y; speed = CFG.SPRINT_SPEED;
    } else if (G.carrier && G.carrier.team !== p.team &&
        dist(G.carrier.x, G.carrier.y, hp.x, hp.y) < 230) {
      // Rush out to narrow the angle when the carrier closes in.
      tx = hp.x + (G.carrier.x - hp.x) * 0.35;
      ty = hp.y + (G.carrier.y - hp.y) * 0.35;
      speed = CFG.SPRINT_SPEED;
    } else { tx = hp.x; ty = hp.y; }
  } else if (G.passTarget === p) {
    // A pass is coming to this player: run to meet the ball.
    tx = G.ball.x; ty = G.ball.y; speed = CFG.SPRINT_SPEED * staminaSpeedMul(p);
  } else if (carrier && !myBall) {
    // Defending: pressers chase the carrier, the rest hold goal-side shape.
    const pressers = myTeam.filter((q) => q.role !== 'GK')
      .sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y))
      .slice(0, tactic.press);
    if (pressers.includes(p)) { tx = carrier.x; ty = carrier.y; speed = CFG.SPRINT_SPEED * staminaSpeedMul(p); }
    else {
      const hp = homePos(p, G.ball, tactic, P);
      tx = hp.x; ty = hp.y;
    }
  } else if (carrier && myBall && p !== carrier) {
    // Attacking support: push up, runners sprint beyond the defence.
    const hp = homePos(p, G.ball, tactic, P);
    const isRunner = p.role === 'FW' || (tactic.runners === 2 && p.role === 'MF');
    tx = hp.x + p.attackDir * (isRunner ? 90 : 30);
    ty = hp.y + (p.slot % 2 ? 24 : -24) * (isRunner ? 1 : 0.4);
    tx = clamp(tx, P.x + 10, P.x + P.w - 10);
    ty = clamp(ty, P.y + 10, P.y + P.h - 10);
    speed = isRunner ? CFG.SPRINT_SPEED * 0.8 : CFG.AI_SPEED;
  } else if (!carrier) {
    // Loose ball: nearest outfield player of each team chases it.
    const chaser = nearestPlayer(myTeam.filter((q) => q.role !== 'GK'), G.ball.x, G.ball.y);
    if (chaser === p) { tx = G.ball.x; ty = G.ball.y; speed = CFG.SPRINT_SPEED * staminaSpeedMul(p); }
    else { const hp = homePos(p, G.ball, tactic, P); tx = hp.x; ty = hp.y; }
  } else {
    const hp = homePos(p, G.ball, tactic, P); tx = hp.x; ty = hp.y;
  }
  const moved = physMoveToward(p, tx, ty, speed, dt);
  physStamina(p, speed > CFG.AI_SPEED, moved > 0.5, dt, tactic.drain);
}

function stepCarrierAI(p, dt) {
  const goal = goalPosFor(1);
  const dec = aiCarrierDecision(p, G.teams[1], G.teams[0], goal, dt);
  if (dec.action === 'shoot') { aiShoot(p, dec.power); return; }
  if (dec.action === 'pass') { if (!aiPass(p, 0)) { /* fall through to dribble */ } else return; }
  const speed = CFG.AI_SPEED * staminaSpeedMul(p);
  physMoveToward(p, dec.x, dec.y, speed, dt);
  physStamina(p, false, true, dt, CFG.TACTICS[G.match.oppTacticIdx].drain);
  physDribble(p, G.ball);
}

function stepHuman(dt) {
  const p = G.controlled;
  if (!p) return;
  const m = G.match;
  const tactic = CFG.TACTICS[m.tacticIdx];
  const mv = Input.moveVec();
  const sprint = Input.down('Shift') && (mv.x !== 0 || mv.y !== 0);
  const speed = (sprint ? CFG.SPRINT_SPEED : CFG.WALK_SPEED) * staminaSpeedMul(p);
  const P = CFG.PITCH;
  const nx = clamp(p.x + mv.x * speed * dt, P.x + 10, P.x + P.w - 10);
  const ny = clamp(p.y + mv.y * speed * dt, P.y + 10, P.y + P.h - 10);
  const moved = dist(p.x, p.y, nx, ny) > 0.5;
  if (mv.x !== 0 || mv.y !== 0) { p.faceX = mv.x; p.faceY = mv.y; }
  p.x = nx; p.y = ny;
  physStamina(p, sprint, moved, dt, tactic.drain);
  // Tactic switch mid-match.
  for (let i = 0; i < 4; i++) if (Input.hit(String(i + 1))) m.tacticIdx = i;
  // Passing: X ground, V through, C lob (only with the ball).
  if (G.carrier === p) {
    if (Input.hit('x')) doPass(0);
    else if (Input.hit('v')) doPass(1);
    else if (Input.hit('c')) doPass(2);
    // Mouse click: pass toward the click point's nearest teammate.
    if (Input.mouse.clicked) {
      const mates = G.teams[0];
      let best = null, bd = 1e9;
      for (const q of mates) {
        if (q === p) continue;
        const d = dist(q.x, q.y, Input.mouse.x, Input.mouse.y);
        if (d < bd) { bd = d; best = q; }
      }
      if (best && bd < 320) {
        G.match.stats.passes[0]++;
        physKick(G.ball, best.x, best.y, CFG.PASS_SPEED, 0);
        G.match.lastTouch = 0;
        p.hasBall = false; G.carrier = null; G.passTarget = best; G.passTargetT = 0.9;
        sfxPass();
      }
    }
    // Shooting: hold SPACE to charge, release to shoot.
    if (Input.down(' ')) {
      G.shotCharging = true;
      G.shotCharge = Math.min(1, G.shotCharge + dt * 1.6);
    } else if (G.shotCharging) {
      doShoot(G.shotCharge);
      G.shotCharging = false; G.shotCharge = 0;
    }
    physDribble(p, G.ball);
  } else if (Input.down(' ')) {
    G.shotCharging = false; G.shotCharge = 0;
  }
}

function stepBall(dt) {
  const b = G.ball, m = G.match;
  // Trail for fast balls (reads at speed).
  const sp = len(b.vx, b.vy);
  if (sp > 420) {
    b.trail.push({ x: b.x, y: b.y, z: b.z });
    if (b.trail.length > 7) b.trail.shift();
  } else if (b.trail.length) b.trail.shift();
  physStepBall(b, dt);
  // Loose-ball pickup: first player within range takes it — but a ball flying
  // faster than 520 px/s cannot be trapped (shots whistle past; only the
  // goalkeeper can deflect one, 40% of the time).
  const ballSp = len(b.vx, b.vy);
  if (!G.carrier) {
    for (let t = 0; t < 2; t++) {
      for (const p of G.teams[t]) {
        if (dist(p.x, p.y, b.x, b.y) < 17 && b.z < 26) {
          if (ballSp > 520) {
            if (p.role === 'GK' && Math.random() < 0.4) {
              b.vx = -b.vx * 0.35; b.vy = (Math.random() - 0.5) * 260; b.z = 0; b.vz = 0;
              m.msg = 'SAVED BY THE KEEPER!'; m.msgT = 1.2;
              sfxKick(0.3);
            }
            continue;
          }
          p.hasBall = true; G.carrier = p; m.lastTouch = t; b.trail.length = 0;
          // A completed pass: the receiver's team keeps it.
          if (G.passTarget === p) { m.stats.passDone[m.lastTouch]++; G.passTarget = null; }
          else G.passTarget = null; // intercepted or loose: the pass is dead
          if (t === 0) pickControlled();
          return;
        }
      }
    }
  }
}

function stepPlay(dt) {
  const m = G.match;
  const ev = matchTickClock(m, dt);
  if (ev === 'half') { matchStartHalf(m, G); m.phase = 'half'; m.phaseT = 0; return; }
  if (ev === 'full') { return; }
  // Timers.
  if (m.goalBannerT > 0) m.goalBannerT -= dt;
  if (m.msgT > 0) m.msgT -= dt;
  if (m.excite > 0) m.excite = Math.max(0, m.excite - dt * 0.35);
  if (G.passTargetT > 0) { G.passTargetT -= dt; if (G.passTargetT <= 0) G.passTarget = null; }
  // Possession clock.
  if (G.carrier) m.stats.possSec[G.carrier.team] += dt;

  // Human control (or AI when auto/demo mode).
  if (G.auto) {
    const c = G.carrier;
    if (c && c.team === 0) {
      // Demo AI plays BIRU too: reuse the carrier decision with BIRU's goal.
      const goal = goalPosFor(0);
      const dec = aiCarrierDecision(c, G.teams[0], G.teams[1], goal, dt);
      if (dec.action === 'shoot') {
        const aimY = goal.y + (Math.random() - 0.5) * 110;
        const speed = CFG.SHOT_MIN_SPEED + (CFG.SHOT_MAX_SPEED - CFG.SHOT_MIN_SPEED) * clamp(dec.power, 0, 1);
        physKick(G.ball, goal.x, aimY, speed, dec.power > 0.6 ? 120 : 0);
        m.stats.shots[0]++; if (Math.abs(aimY - goal.y) < CFG.GOAL_MOUTH / 2) m.stats.onTarget[0]++;
        m.lastTouch = 0; c.hasBall = false; G.carrier = null; sfxKick(dec.power);
      } else if (dec.action === 'pass') {
        const t = bestPassTarget(c, G.teams[0], G.teams[1]);
        if (t) { m.stats.passes[0]++; physKick(G.ball, t.x, t.y, CFG.PASS_SPEED, 0); m.lastTouch = 0; c.hasBall = false; G.carrier = null; G.passTarget = t; G.passTargetT = 0.9; sfxPass(); }
      } else {
        physMoveToward(c, dec.x, dec.y, CFG.AI_SPEED * staminaSpeedMul(c), dt);
        physStamina(c, false, true, dt, 1);
        physDribble(c, G.ball);
      }
    } else if (!G.carrier) {
      // no-op: chasers below handle it
    }
  } else {
    stepHuman(dt);
  }

  // AI for everyone else.
  for (let t = 0; t < 2; t++) {
    for (const p of G.teams[t]) {
      if (p === G.controlled && !G.auto) continue;
      if (G.carrier === p && t === 1) { stepCarrierAI(p, dt); continue; }
      if (G.carrier === p && t === 0 && G.auto) continue; // handled above
      stepAIPlayer(p, dt);
    }
  }

  stepBall(dt);
  if (G.carrier) physDribble(G.carrier, G.ball);

  // Tackling: a defender glued to the carrier pokes the ball loose.
  if (G.carrier) {
    const foes = G.teams[1 - G.carrier.team];
    const near = nearestPlayer(foes, G.carrier.x, G.carrier.y);
    if (near && dist(near.x, near.y, G.carrier.x, G.carrier.y) < 18) {
      G.tackleT = (G.tackleT || 0) + dt;
      if (G.tackleT > 0.45) {
        const c = G.carrier;
        const dx = G.ball.x - near.x, dy = G.ball.y - near.y;
        const dl = Math.max(1, len(dx, dy));
        G.ball.vx = (dx / dl) * 260; G.ball.vy = (dy / dl) * 260;
        c.hasBall = false; G.carrier = null; G.tackleT = 0;
        m.msg = 'TACKLED!'; m.msgT = 1.0;
        sfxPass();
      }
    } else G.tackleT = 0;
  }

  // Goal?
  const scorer = matchGoalScored(G.ball, G);
  if (scorer >= 0) { matchOnGoal(m, G, scorer); return; }
  // Out of bounds?
  if (!G.carrier) matchOutOfBounds(m, G);
  // Switch control when possession changed under the human.
  if (!G.auto && G.carrier && G.carrier.team === 0 && G.controlled !== G.carrier) pickControlled();
  if (!G.auto && !G.carrier && G.controlled) {
    // Ball loose: control nearest teammate to the ball.
    const near = nearestPlayer(G.teams[0], G.ball.x, G.ball.y);
    if (near !== G.controlled) setControlled(near);
  }
}

function step(dt) {
  const m = G.match;
  G.t += dt;
  if (m.phase === 'tactic') {
    for (let i = 0; i < 4; i++) if (Input.hit(String(i + 1))) m.tacticIdx = i;
    if (Input.hit('Enter') || Input.hit(' ')) {
      matchStartHalf(m, G);
      m.phase = 'play';
      sfxWhistle(false);
    }
    return;
  }
  if (m.phase === 'goal') {
    m.phaseT += dt;
    if (m.goalBannerT > 0) m.goalBannerT -= dt;
    if (m.excite > 0) m.excite = Math.max(0, m.excite - dt * 0.3);
    if (m.phaseT > 2.4) { matchStartHalf(m, G); m.phase = 'play'; }
    return;
  }
  if (m.phase === 'half') {
    m.phaseT += dt;
    if (m.phaseT > 2.5) { m.phase = 'play'; sfxWhistle(false); }
    return;
  }
  if (m.phase === 'full') {
    if (Input.hit('r')) {
      const keepScale = m.timeScale;
      G.match = makeMatch();
      G.match.timeScale = keepScale;
      G.match.phase = 'tactic';
    }
    return;
  }
  if (m.phase === 'pause') { if (Input.hit('p')) m.phase = 'play'; return; }
  if (Input.hit('p')) { m.phase = 'pause'; return; }
  stepPlay(dt);
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  step(dt);
  renderFrame(G.ctx, G, G.t);
  Input.endFrame();
  requestAnimationFrame(frame);
}

function boot() {
  const canvas = document.getElementById('game');
  G.ctx = canvas.getContext('2d');
  Input.init(canvas);
  const q = new URLSearchParams(location.search);
  G.auto = q.get('auto') === '1';
  if (q.get('fast') === '1') G.match.timeScale = 8;
  if (q.get('tactic')) {
    const ti = parseInt(q.get('tactic'), 10);
    if (ti >= 0 && ti < 4) G.match.tacticIdx = ti;
  }
  // Deterministic-ish opponent tactic per load.
  G.match.oppTacticIdx = 0;
  // Start on the tactic screen with teams placed for the backdrop.
  matchStartHalf(G.match, G);
  G.match.phase = 'tactic';
  G.match.clockSec = 0;
  G.carrier = null;
  G.teams[0].forEach((p) => { p.hasBall = false; });
  G.teams[1].forEach((p) => { p.hasBall = false; });
  // Expose state for automated play-testing.
  window.__game = G;
  window.__match = G.match;
  requestAnimationFrame(frame);
}
window.addEventListener('load', boot);
