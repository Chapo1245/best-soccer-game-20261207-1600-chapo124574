// crowd.js — the crowd in the stands, and how it reacts to goals.
const CROWD_COLORS = ['#f87171', '#fbbf24', '#60a5fa', '#a78bfa', '#34d399', '#f472b6', '#e5e7eb'];

// Deterministic pseudo-random from an index (stable crowd, no Math.random per frame).
function crowdRand(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Draw the two stands (top and bottom rows of crowd dots). Excitement 0..1
// makes the dots jump and wave when a goal goes in.
function crowdDrawStands(ctx, excite, t) {
  const P = CFG.PITCH;
  for (const row of [0, 1]) {
    const yBase = row === 0 ? P.y - 14 : P.y + P.h + 14;
    const n = 150;
    for (let i = 0; i < n; i++) {
      const x = P.x + 10 + (i / (n - 1)) * (P.w - 20);
      const jump = excite > 0.05 ? Math.abs(Math.sin(t * 9 + i * 0.7)) * 9 * excite : 0;
      const c = CROWD_COLORS[Math.floor(crowdRand(i + row * 1000) * CROWD_COLORS.length)];
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, yBase + (row === 0 ? 4 : -4) - jump, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
