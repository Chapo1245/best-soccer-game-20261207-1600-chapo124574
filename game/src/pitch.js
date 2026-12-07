// pitch.js — draws the pitch, goals, and crowd stands.
function pitchDraw(ctx, crowdExcite, t) {
  const P = CFG.PITCH;
  // Surround: dark green apron, then the pitch.
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, CFG.HUD_H, CFG.W, CFG.H - CFG.HUD_H);
  // Mowing stripes.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#15803d' : '#16a34a';
    ctx.fillRect(P.x + (i * P.w) / 12, P.y, P.w / 12, P.h);
  }
  // Crowd stands: dotted rows above and below the pitch.
  crowdDrawStands(ctx, crowdExcite, t);
  // Pitch border.
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
  ctx.strokeRect(P.x, P.y, P.w, P.h);
  const cx = P.x + P.w / 2, cy = P.y + P.h / 2;
  // Halfway line + centre circle + spot.
  ctx.beginPath(); ctx.moveTo(cx, P.y); ctx.lineTo(cx, P.y + P.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 78, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
  // Penalty + goal areas, both ends.
  for (const dir of [1, -1]) {
    const bx = dir > 0 ? P.x : P.x + P.w;
    const s = dir > 0 ? 1 : -1;
    ctx.strokeRect(dir > 0 ? P.x : P.x - 150, cy - 150, 150, 300);
    ctx.strokeRect(dir > 0 ? P.x : P.x - 62, cy - 92, 62, 184);
    ctx.beginPath(); ctx.arc(bx + s * 108, cy, 4, 0, Math.PI * 2); ctx.fill();
    // Penalty arc.
    ctx.beginPath(); ctx.arc(bx + s * 108, cy, 62, dir > 0 ? -0.93 : Math.PI - 0.93, dir > 0 ? 0.93 : Math.PI + 0.93); ctx.stroke();
    // Goal: white posts + net hatching, drawn outside the pitch.
    const gy0 = cy - CFG.GOAL_MOUTH / 2, gy1 = cy + CFG.GOAL_MOUTH / 2;
    const gx0 = dir > 0 ? P.x - CFG.GOAL_DEPTH : P.x + P.w;
    const gx1 = dir > 0 ? P.x : P.x + P.w + CFG.GOAL_DEPTH;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx0, gx1), gy0, CFG.GOAL_DEPTH, CFG.GOAL_MOUTH);
    ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 2;
    for (let gx = Math.min(gx0, gx1); gx <= Math.max(gx0, gx1); gx += 8) {
      ctx.beginPath(); ctx.moveTo(gx, gy0); ctx.lineTo(gx, gy1); ctx.stroke();
    }
    for (let gy = gy0; gy <= gy1; gy += 10) {
      ctx.beginPath(); ctx.moveTo(Math.min(gx0, gx1), gy); ctx.lineTo(Math.max(gx0, gx1), gy); ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(bx, gy0); ctx.lineTo(bx, gy1); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx, gy0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx, gy1, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Corner arcs.
  ctx.lineWidth = 3;
  for (const [cx2, cy2, a0] of [[P.x, P.y, 0], [P.x + P.w, P.y, Math.PI / 2], [P.x, P.y + P.h, -Math.PI / 2], [P.x + P.w, P.y + P.h, Math.PI]]) {
    ctx.beginPath(); ctx.arc(cx2, cy2, 12, a0, a0 + Math.PI / 2); ctx.stroke();
  }
}
