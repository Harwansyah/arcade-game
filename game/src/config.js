// NOVA SALVAGE — tuning, palette and scoring. One place for every number the
// rest of the game reads, so balancing never means hunting through logic files.

export const VIEW = { width: 1280, height: 720 };

export const PALETTE = {
  bgTop: '#0a1030',
  bgBottom: '#05060f',
  star: '#cfe8ff',
  player: '#37f5d3',
  playerGlow: '#19c8a6',
  bullet: '#ffe45e',
  shard: '#ffb347',
  shardGlow: '#ff8c1a',
  rock: '#b9c6ff',
  rockEdge: '#7d8fe8',
  mine: '#ff4d6d',
  hunter: '#ff5df2',
  shield: '#5ec8ff',
  magnet: '#c77dff',
  overdrive: '#ffe45e',
  text: '#eaf6ff',
  dim: '#8fa8c8',
  danger: '#ff4d6d',
  ok: '#37f5d3',
};

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 430,
  drag: 3.2,
  fireInterval: 0.16,
  overdriveInterval: 0.065,
  bulletSpeed: 640,
  lives: 3,
  invulnerableSeconds: 2.2,
  magnetRadius: 130,
  magnetPowerSeconds: 8,
  overdriveSeconds: 8,
};

export const ROCKS = {
  // size: radius, score, splitInto, speed range
  big: { radius: 46, score: 100, split: 'medium', splitCount: 2, speed: [42, 78] },
  medium: { radius: 28, score: 50, split: 'small', splitCount: 2, speed: [70, 120] },
  small: { radius: 15, score: 25, split: null, splitCount: 0, speed: [110, 175] },
};

export const SCORING = {
  shard: 10,
  mine: 75,
  hunter: 150,
  comboMax: 8,
  comboWindowSeconds: 2.5,
  waveClearBonus: 250,
};

export const WAVES = {
  rocksBase: 4,
  rocksPerWave: 2,
  minesFromWave: 2,
  huntersFromWave: 3,
  speedBonusPerWave: 0.07,
  breatherSeconds: 2.5,
};

export const SHARD = { radius: 7, value: SCORING.shard, lifeSeconds: 9, pullRadius: 150, pullSpeed: 520 };
export const MINE = { radius: 17, score: SCORING.mine, blastRadius: 95, fuseSeconds: 0.9 };
export const HUNTER = { radius: 18, score: SCORING.hunter, speed: 150, turnRate: 2.6 };
export const POWERUP = { radius: 14, fallSpeed: 55, dropChance: 0.16 };
