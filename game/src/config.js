// Emberfall Isle: every tuning number and colour in one place.
// The world is a fixed island; the camera shows a 1280x720 window of it,
// so no rule below depends on the screen size.

export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 1800, height: 1200, water: 90 };

export const DAY_LENGTH = 150;
export const WIN_DAYS = 3;

export const PLAYER = {
  radius: 20,
  speed: 210,
  maxHp: 100,
  maxHunger: 100,
  hungerPerSecond: 0.4,
  starvePerSecond: 3,
  swingRange: 78,
  swingArc: 1.9,
  swingDamage: 30,
  swingCooldown: 0.45,
  gatherRange: 62,
  gatherCooldown: 0.7,
  hurtCooldown: 0.9,
};

export const WOLF = {
  radius: 18,
  speed: 120,
  nightSpeed: 145,
  maxHp: 60,
  biteDamage: 8,
  biteCooldown: 1.8,
  meatDrop: 1,
  peltDrop: 1,
};

export const NODE = {
  treeHits: 4,
  rockHits: 4,
  bushHits: 3,
  respawnSeconds: 55,
};

export const RECIPES = {
  campfire: { wood: 8, stone: 4, label: 'Campfire', key: '1' },
  fence: { wood: 6, label: 'Fence', key: '2' },
  shelter: { wood: 12, fiber: 4, label: 'Shelter', key: '3' },
};

export const PALETTE = {
  waterDeep: '#1d4e6b',
  waterShallow: '#2f7d9a',
  sand: '#d9c48a',
  grass: '#5d9b4a',
  grassDark: '#4a7d3c',
  grassLight: '#79b45e',
  treeTrunk: '#6b4a2f',
  treeLeaf: '#2f6b34',
  treeLeafLight: '#4a8f3f',
  rock: '#8d9299',
  rockDark: '#6e737a',
  berry: '#d94f5c',
  playerCloak: '#2e8f86',
  playerHat: '#e0b64f',
  wolf: '#5a6068',
  wolfDark: '#3c4148',
  fire: '#ff9a2e',
  fireCore: '#ffd23e',
  hudPanel: 'rgba(16, 24, 20, 0.78)',
  hudText: '#f2ead8',
  hudMuted: '#b8c4a8',
  danger: '#e5534b',
};

export const FONT = '"Trebuchet MS", system-ui, sans-serif';
export const BEST_KEY = 'emberfall-isle.best-days';
