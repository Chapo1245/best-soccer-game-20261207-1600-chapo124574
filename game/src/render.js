// render.js — draws one frame: scoreboard, pitch, players, ball, HUD, screens.
function renderScoreboard(ctx, G) {
  const m = G.match;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, CFG.W, CFG.HUD_H);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, CFG.HUD_H - 4, CFG.W, 4);
  // Team chips + score, centred.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const cx = CFG.W / 2;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = CFG.TEAMS[0].color;
  ctx.fillText('BIRU', cx - 190, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(m.score[0] + '  -  ' + m.score[1], cx, 28);
  ctx.fillStyle = CFG.TEAMS[1].color;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('MERAH', cx + 190, 26);
  // Tactic, left side.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('TACTIC: ' + CFG.TACTICS[m.tacticIdx].name + '  [1-4]', 16, 22);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px sans-serif';
  ctx.fillText('5v5  ·  12 pass combos  ·  3 stamina zones', 16, 46);
  // Clock + half, right side.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(matchClockText(m), CFG.W - 16, 28);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(matchHalfText(m), CFG.W - 16, 52);
  ctx.textAlign = 'center';
}

function renderBallTrail(ctx, G) {
  const b = G.ball;
  if (b.trail.length < 2) return;
  for (let i = 0; i < b.trail.length; i++) {
    const p = b.trail[i];
    const a = (i / b.trail.length) * 0.45;
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(p.x, p.y - (p.z || 0), 3 + i * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderPlayers(ctx, G) {
  for (let t = 0; t < 2; t++) {
    for (const p of G.teams[t]) {
      const team = CFG.TEAMS[t];
      // Shadow.
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(p.x + 2, p.y + 10, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
      // Body: kit colour with trim ring; controlled player gets a white ring + arrow.
      ctx.fillStyle = team.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = team.trim; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke();
      // Stamina tint: SPENT players show a red dot, WINDED a yellow dot.
      const z = staminaZone(p);
      if (z !== 'FRESH') {
        ctx.fillStyle = z === 'WINDED' ? '#facc15' : '#ef4444';
        ctx.beginPath(); ctx.arc(p.x + 9, p.y - 9, 4, 0, Math.PI * 2); ctx.fill();
      }
      // Number.
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(p.num), p.x, p.y + 0.5);
      // Controlled marker.
      if (p.controlled) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, 18, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 30); ctx.lineTo(p.x - 7, p.y - 20); ctx.lineTo(p.x + 7, p.y - 20);
        ctx.closePath(); ctx.fill();
      }
      // Pass target highlight.
      if (G.passTarget === p) {
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(p.x, p.y, 21, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
}

function renderBall(ctx, G) {
  const b = G.ball;
  const lift = b.z || 0;
  // Shadow on the ground (shrinks as the ball rises).
  const sh = Math.max(0.35, 1 - lift / 90);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 3, 8 * sh, 3.5 * sh, 0, 0, Math.PI * 2); ctx.fill();
  // Ball: white with black patches, bigger while lifted (reads at speed).
  const r = 9 + lift * 0.06;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, b.y - lift, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(b.x, b.y - lift, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath(); ctx.arc(b.x, b.y - lift, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x - r * 0.55, b.y - lift - r * 0.4, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + r * 0.55, b.y - lift + r * 0.35, 2, 0, Math.PI * 2); ctx.fill();
}

function renderHUD(ctx, G) {
  const m = G.match, p = G.controlled;
  // Bottom bar: stamina of the controlled player + pass stats.
  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  ctx.fillRect(0, CFG.H - 44, CFG.W, 44);
  if (p) {
    const z = staminaZone(p);
    const col = z === 'FRESH' ? '#22c55e' : z === 'WINDED' ? '#eab308' : '#ef4444';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('YOU  #' + p.num + '  ' + p.role + '  ·  STAMINA ' + z, 16, CFG.H - 22);
    ctx.fillStyle = '#334155';
    ctx.fillRect(300, CFG.H - 30, 220, 16);
    ctx.fillStyle = col;
    ctx.fillRect(300, CFG.H - 30, 220 * (p.stamina / 100), 16);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1;
    ctx.strokeRect(300, CFG.H - 30, 220, 16);
    // Zone ticks at 33 / 66.
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(300 + 220 * 0.33 - 1, CFG.H - 30, 2, 16);
    ctx.fillRect(300 + 220 * 0.66 - 1, CFG.H - 30, 2, 16);
  }
  const s = m.stats;
  const poss0 = m.stats.possSec[0] + m.stats.possSec[1] > 0
    ? Math.round((m.stats.possSec[0] / (m.stats.possSec[0] + m.stats.possSec[1])) * 100) : 50;
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '14px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('PASSES ' + s.passDone[0] + '/' + s.passes[0] + '   SHOTS ' + s.shots[0] +
    '   POSSESSION ' + poss0 + '%', CFG.W - 16, CFG.H - 22);
  ctx.textAlign = 'center';
  // Transient message (throw-in etc): pill at the top centre of the pitch.
  if (m.msgT > 0) {
    ctx.font = 'bold 20px sans-serif';
    const w = ctx.measureText(m.msg).width + 36;
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.fillRect(CFG.W / 2 - w / 2, CFG.PITCH.y + 14, w, 34);
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
    ctx.strokeRect(CFG.W / 2 - w / 2, CFG.PITCH.y + 14, w, 34);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(m.msg, CFG.W / 2, CFG.PITCH.y + 32);
  }
}

function renderGoalBanner(ctx, G) {
  const m = G.match;
  if (m.goalBannerT <= 0) return;
  const a = clamp(m.goalBannerT / 2.2, 0, 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(15,23,42,0.85)';
  const w = 560, h = 84, x = (CFG.W - w) / 2, y = 250;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(m.goalBanner, CFG.W / 2, y + h / 2);
  ctx.restore();
}

function renderTacticScreen(ctx, G) {
  const m = G.match;
  ctx.fillStyle = 'rgba(2,20,10,0.82)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('KICK-OFF CUP — 5v5', CFG.W / 2, 130);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#bbf7d0';
  ctx.fillText('BIRU (you) vs MERAH  ·  90 minutes  ·  first pick a tactic', CFG.W / 2, 178);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.fillText('CHOOSE YOUR TACTIC  —  press 1-4', CFG.W / 2, 235);
  CFG.TACTICS.forEach((t, i) => {
    const y = 285 + i * 62, sel = i === m.tacticIdx;
    ctx.fillStyle = sel ? 'rgba(253,224,71,0.22)' : 'rgba(255,255,255,0.06)';
    ctx.fillRect(CFG.W / 2 - 330, y - 24, 660, 48);
    ctx.strokeStyle = sel ? '#fde047' : '#475569'; ctx.lineWidth = sel ? 3 : 1;
    ctx.strokeRect(CFG.W / 2 - 330, y - 24, 660, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText((i + 1) + '  ' + t.name, CFG.W / 2 - 310, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '17px sans-serif';
    ctx.fillText('line ' + Math.round(t.line * 100) + '%  ·  press x' + t.press +
      '  ·  runners x' + t.runners + '  ·  stamina x' + t.drain, CFG.W / 2 + 310, y);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '18px sans-serif';
  ctx.fillText('ENTER to kick off  ·  move WASD / arrows  ·  X / V / C pass  ·  SPACE shoot  ·  SHIFT sprint', CFG.W / 2, 565);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '15px sans-serif';
  ctx.fillText('12 pass combos: 3 pass types × 4 outfield teammates  ·  3 stamina zones change your speed', CFG.W / 2, 595);
}

function renderHalfScreen(ctx, G) {
  ctx.fillStyle = 'rgba(2,20,10,0.78)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('HALF-TIME', CFG.W / 2, 300);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('BIRU ' + G.match.score[0] + '  -  ' + G.match.score[1] + ' MERAH', CFG.W / 2, 360);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#bbf7d0';
  ctx.fillText('Second half starts in a moment — teams swap ends', CFG.W / 2, 410);
}

function renderFullScreen(ctx, G) {
  const m = G.match, s = m.stats;
  ctx.fillStyle = 'rgba(2,20,10,0.85)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('FULL-TIME', CFG.W / 2, 170);
  ctx.font = 'bold 40px sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.fillText('BIRU ' + m.score[0] + '  -  ' + m.score[1] + ' MERAH', CFG.W / 2, 240);
  const win = m.score[0] > m.score[1] ? 'BIRU WINS THE CUP!' : m.score[0] < m.score[1] ? 'MERAH WINS — REMATCH?' : 'A DRAW — HONOURS SHARED';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(win, CFG.W / 2, 300);
  const poss0 = s.possSec[0] + s.possSec[1] > 0 ? Math.round((s.possSec[0] / (s.possSec[0] + s.possSec[1])) * 100) : 50;
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#e2e8f0';
  const rows = [
    'Passes   BIRU ' + s.passDone[0] + '/' + s.passes[0] + '    MERAH ' + s.passDone[1] + '/' + s.passes[1],
    'Shots    BIRU ' + s.shots[0] + ' (' + s.onTarget[0] + ' on target)    MERAH ' + s.shots[1] + ' (' + s.onTarget[1] + ' on target)',
    'Possession   BIRU ' + poss0 + '%   —   MERAH ' + (100 - poss0) + '%',
  ];
  rows.forEach((r, i) => ctx.fillText(r, CFG.W / 2, 360 + i * 36));
  ctx.fillStyle = '#94a3b8';
  ctx.font = '18px sans-serif';
  ctx.fillText('Press R to play again', CFG.W / 2, 520);
}

function renderFrame(ctx, G, t) {
  ctx.clearRect(0, 0, CFG.W, CFG.H);
  pitchDraw(ctx, G.match.excite, t);
  renderBallTrail(ctx, G);
  renderPlayers(ctx, G);
  renderBall(ctx, G);
  renderScoreboard(ctx, G);
  if (G.match.phase === 'play' || G.match.phase === 'goal') renderHUD(ctx, G);
  renderGoalBanner(ctx, G);
  if (G.match.phase === 'tactic') renderTacticScreen(ctx, G);
  if (G.match.phase === 'half') renderHalfScreen(ctx, G);
  if (G.match.phase === 'full') renderFullScreen(ctx, G);
  if (G.match.phase === 'pause') {
    ctx.fillStyle = 'rgba(2,20,10,0.7)';
    ctx.fillRect(0, 0, CFG.W, CFG.H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — press P to resume', CFG.W / 2, CFG.H / 2);
  }
}
