// config.js — tuning constants for the full 5v5 match (Variant A).
// Every number here is live in the game: 5v5 players, 4 tactics, 3 pass types,
// 3 stamina zones, 2 halves of 45 game-minutes.
const CFG = {
  W: 1280, H: 720,
  HUD_H: 64,
  // Pitch rectangle (inside the canvas, below the scoreboard bar).
  PITCH: { x: 48, y: 80, w: 1184, h: 560 },
  GOAL_MOUTH: 150,      // goal mouth height in px
  GOAL_DEPTH: 30,
  TEAM_SIZE: 5,         // 5v5: 1 goalkeeper + 4 outfield
  // Match clock: 90 game-minutes, 1 game-minute = 2 real seconds (180 s total).
  GAME_MIN_PER_SEC: 0.5,
  HALF_MINUTES: 45,
  FULL_MINUTES: 90,
  // Stamina: 3 zones — FRESH > 66, WINDED 33..66, SPENT < 33.
  STAMINA_MAX: 100,
  STAMINA_SPRINT_DRAIN: 22,   // per second while sprinting
  STAMINA_JOG_DRAIN: 2,       // per second while moving
  STAMINA_RECOVER: 9,         // per second while idle / walking
  ZONE_FRESH: 66, ZONE_WINDED: 33,
  SPEED_FRESH: 1.0, SPEED_WINDED: 0.86, SPEED_SPENT: 0.66,
  // Movement (px per second at 60 fps baseline).
  WALK_SPEED: 205, SPRINT_SPEED: 305, AI_SPEED: 235,
  BALL_FRICTION: 0.4,          // per-second velocity retention factor base
  BALL_MAX_SPEED: 1150,
  PASS_SPEED: 560, THROUGH_SPEED: 720, LOB_SPEED: 480,
  SHOT_MIN_SPEED: 620, SHOT_MAX_SPEED: 1080,
  // 4 tactics: [name, lineHeight, pressers, runners, staminaDrainMul]
  TACTICS: [
    { name: 'BALANCED',    line: 0.50, press: 1, runners: 1, drain: 1.0 },
    { name: 'ATTACKING',   line: 0.68, press: 1, runners: 2, drain: 1.15 },
    { name: 'COUNTER',     line: 0.34, press: 0, runners: 2, drain: 0.9 },
    { name: 'HIGH PRESS',  line: 0.62, press: 2, runners: 1, drain: 1.5 },
  ],
  // 3 pass types x 4 outfield teammates = 12 pass combinations.
  PASS_TYPES: [
    { key: 'X', name: 'GROUND',  speed: 560 },
    { key: 'V', name: 'THROUGH', speed: 720 },
    { key: 'C', name: 'LOB',     speed: 480 },
  ],
  TEAMS: [
    { name: 'BIRU',  short: 'BIR', color: '#2563eb', dark: '#1e40af', trim: '#ffffff', attackDir: +1 },
    { name: 'MERAH', short: 'MER', color: '#dc2626', dark: '#991b1b', trim: '#fde68a', attackDir: -1 },
  ],
};
