// NEON COMET — Arcade Rush: tuning constants and the neon palette.
// One job: every number the rest of the game balances on lives here,
// so difficulty and look can be tuned without touching game logic.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const PALETTE = {
  spaceTop: '#04041a',
  spaceBottom: '#0d0526',
  gridLine: 'rgba(64, 224, 255, 0.16)',
  starWhite: '#eaf6ff',
  shipCyan: '#22e6ff',
  shipCore: '#e8feff',
  trailCyan: 'rgba(34, 230, 255, 0.55)',
  asteroidMagenta: '#ff2ea6',
  asteroidDark: '#a3126e',
  orbGold: '#ffd23f',
  orbGoldCore: '#fff3c4',
  dangerRed: '#ff3b30',
  textWhite: '#f2f7ff',
  textDim: '#9fb4d8',
  panelBg: 'rgba(6, 8, 32, 0.82)',
  panelEdge: '#22e6ff',
};

export const PLAYER = {
  radius: 16,
  accel: 1500,
  maxSpeed: 460,
  drag: 0.90,
  trailLength: 26,
  stunSeconds: 1.0,
  invulnerableSeconds: 2.0,
  startLives: 3,
};

export const BLAST = {
  cost: 30,
  radius: 140,
  maxEnergy: 100,
  regenPerSecond: 14,
  killScore: 5,
};

export const ORB = {
  radius: 13,
  baseScore: 10,
  chainWindowSeconds: 3.5,
  comboSteps: [3, 7, 12],
  missResetsCombo: true,
  rainbowScore: 50,
  shieldSeconds: 6,
};

export const ASTEROID = {
  baseSpawnSeconds: 1.15,
  minSpawnSeconds: 0.34,
  baseSpeed: 90,
  speedPerWave: 16,
  maxSpeed: 330,
  minRadius: 13,
  maxRadius: 34,
  radiusPerWave: 1.1,
  maxRadiusCap: 46,
  nearMissBand: 30,
  nearMissScore: 5,
};

export const WAVE = {
  advanceSeconds: 25,
  advanceOrbs: 40,
  bannerSeconds: 2.2,
};

// Points for a gold orb at a given combo multiplier.
export function orbScore(multiplier) {
  return ORB.baseScore * multiplier;
}

// Combo multiplier from the current pickup chain length.
export function comboForChain(chain) {
  if (chain >= ORB.comboSteps[2]) return 4;
  if (chain >= ORB.comboSteps[1]) return 3;
  if (chain >= ORB.comboSteps[0]) return 2;
  return 1;
}

// Asteroid spawn interval for a wave: faster as waves climb.
export function spawnIntervalForWave(wave) {
  const interval = ASTEROID.baseSpawnSeconds - (wave - 1) * 0.09;
  return Math.max(ASTEROID.minSpawnSeconds, interval);
}

// Asteroid drift speed range for a wave.
export function asteroidSpeedForWave(wave) {
  const top = Math.min(
    ASTEROID.maxSpeed,
    ASTEROID.baseSpeed + (wave - 1) * ASTEROID.speedPerWave,
  );
  return { min: top * 0.55, max: top };
}
