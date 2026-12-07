// match.js — the match state machine: clock, score, goals, restarts, stats.
// Phases: 'tactic' (pick a tactic) -> 'play' -> 'goal' (celebration) ->
// 'play' ... -> 'half' -> 'play' -> 'full' (full-time result screen).
function makeMatch() {
  return {
    phase: 'tactic', phaseT: 0,
    score: [0, 0],                 // [BIRU, MERAH]
    clockSec: 0,                   // real seconds elapsed (scaled by timeScale)
    timeScale: 1,                  // 1 = normal, 8 = fast (test/demo)
    half: 1,
    tacticIdx: 0,
    oppTacticIdx: 0,
    goalBanner: '', goalBannerT: 0,
    excite: 0,                     // crowd excitement 0..1
    lastTouch: 0,                  // team index that last touched the ball
    lastGoalTeam: 1,               // team that scored last (MERAH kicks off half 2 if 0-0)
    msg: '', msgT: 0,
    stats: {
      passes: [0, 0], passDone: [0, 0],
      shots: [0, 0], onTarget: [0, 0],
      possSec: [0, 0],
    },
  };
}

// Game-minutes shown on the clock (90-minute match, 2 s real = 1 game-minute).
function matchClockMinutes(m) { return m.clockSec * CFG.GAME_MIN_PER_SEC * m.timeScale; }
function matchClockText(m) {
  const mins = Math.floor(matchClockMinutes(m));
  const secs = Math.floor((matchClockMinutes(m) - mins) * 60);
  return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
}
function matchHalfText(m) { return m.half === 1 ? '1ST HALF' : '2ND HALF'; }

// Goal mouth test: ball fully over the goal line inside the mouth.
// The scorer is whichever team is currently attacking that end
// (attack directions swap at half-time).
function matchGoalScored(ball, G) {
  const P = CFG.PITCH, cy = P.y + P.h / 2, half = CFG.GOAL_MOUTH / 2;
  const atkRight = G.teams[0][0].attackDir > 0 ? 0 : 1; // team attacking right
  const atkLeft = 1 - atkRight;
  if (ball.x <= P.x + 2 && Math.abs(ball.y - cy) < half) return atkLeft;
  if (ball.x >= P.x + P.w - 2 && Math.abs(ball.y - cy) < half) return atkRight;
  return -1;
}

function matchStartHalf(m, G) {
  const P = CFG.PITCH;
  // BIRU attacks right in half 1, left in half 2.
  const dir0 = m.half === 1 ? +1 : -1;
  placeTeam(G.teams[0], dir0, P);
  placeTeam(G.teams[1], -dir0, P);
  G.teams[0].forEach((p) => { p.attackDir = dir0; });
  G.teams[1].forEach((p) => { p.attackDir = -dir0; });
  G.ball.x = P.x + P.w / 2; G.ball.y = P.y + P.h / 2;
  G.ball.vx = 0; G.ball.vy = 0; G.ball.z = 0; G.ball.vz = 0;
  G.carrier = null; G.controlled = null;
  // Kickoff to the team that conceded (or BIRU at match start).
  const koTeam = m.score[0] + m.score[1] === 0 && m.half === 1 ? 0 : 1 - m.lastGoalTeam;
  const fw = G.teams[koTeam].find((p) => p.role === 'FW');
  if (fw) { fw.hasBall = true; G.carrier = fw; G.ball.x = fw.x + fw.attackDir * 15; G.ball.y = fw.y; }
  m.lastTouch = koTeam;
}

function matchOnGoal(m, G, scorerTeam) {
  m.score[scorerTeam]++;
  m.lastGoalTeam = scorerTeam;
  m.goalBanner = 'GOAL! ' + CFG.TEAMS[scorerTeam].name + ' SCORES';
  m.goalBannerT = 2.2;
  m.excite = 1;
  m.phase = 'goal'; m.phaseT = 0;
  sfxGoal();
}

// Ball out of bounds (not a goal): throw-in / goal kick, possession to the
// team that did NOT touch it last. Ball is placed at the touch point.
function matchOutOfBounds(m, G) {
  const P = CFG.PITCH, b = G.ball;
  if (b.x <= P.x || b.x >= P.x + P.w || b.y <= P.y || b.y >= P.y + P.h) {
    const recv = 1 - m.lastTouch;
    b.x = clamp(b.x, P.x + 6, P.x + P.w - 6);
    b.y = clamp(b.y, P.y + 6, P.y + P.h - 6);
    b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0;
    const near = nearestPlayer(G.teams[recv], b.x, b.y);
    if (near) { near.x = clamp(b.x - near.attackDir * 20, P.x + 8, P.x + P.w - 8); near.y = b.y; near.hasBall = true; G.carrier = near; }
    m.msg = 'THROW-IN ' + CFG.TEAMS[recv].name;
    m.msgT = 1.2;
    return true;
  }
  return false;
}

// Advance the clock; returns 'half' | 'full' | null at the boundaries.
function matchTickClock(m, dt) {
  if (m.phase !== 'play') return null;
  m.clockSec += dt;
  const mins = matchClockMinutes(m);
  if (m.half === 1 && mins >= CFG.HALF_MINUTES) {
    m.half = 2; m.phase = 'half'; m.phaseT = 0; sfxWhistle(true);
    return 'half';
  }
  if (m.half === 2 && mins >= CFG.FULL_MINUTES) {
    m.phase = 'full'; m.phaseT = 0; sfxWhistle(true);
    return 'full';
  }
  return null;
}
