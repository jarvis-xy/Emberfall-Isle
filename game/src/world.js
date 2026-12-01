// Emberfall Isle: the rules and the state, with no drawing and no browser
// in it. A keeper gathers on a small island by day, builds a camp, and
// holds off wolves by night. Survive three full days to win the isle.
import { DAY_LENGTH, NODE, PLAYER, RECIPES, WOLF, WIN_DAYS, WORLD } from './config.js';
import { addItem, canAfford, emptyInventory, payFor } from './crafting.js';
import { clamp, distance, range } from './random.js';
import { updateWolves } from './enemies.js';

export const EVENT_GATHER = 1;
export const EVENT_BUILD = 2;
export const EVENT_HURT = 4;
export const EVENT_WOLF_DOWN = 8;
export const EVENT_EAT = 16;
export const EVENT_OVER = 32;
export const EVENT_WIN = 64;
export const EVENT_DAY = 128;
export const EVENT_DENIED = 256;

const NODE_YIELD = {
  tree: { wood: 1 },
  rock: { stone: 1 },
  bush: { berry: 1 },
};
const NODE_HITS = { tree: NODE.treeHits, rock: NODE.rockHits, bush: NODE.bushHits };

function scatter(random, count, margin) {
  const points = [];
  for (let i = 0; i < count; i += 1) {
    points.push({
      x: range(random, WORLD.water + margin, WORLD.width - WORLD.water - margin),
      y: range(random, WORLD.water + margin, WORLD.height - WORLD.water - margin),
    });
  }
  return points;
}

export function daylightAt(elapsed) {
  const dayT = (elapsed % DAY_LENGTH) / DAY_LENGTH;
  return clamp(Math.sin(Math.PI * (dayT + 0.08) / 0.7), 0, 1);
}

export function isNightAt(elapsed) {
  return daylightAt(elapsed) < 0.25;
}

export function createWorld(random) {
  const state = {
    elapsed: 0,
    day: 1,
    player: {
      x: WORLD.width / 2, y: WORLD.height / 2, facing: 1, moving: false,
      hp: PLAYER.maxHp, hunger: PLAYER.maxHunger,
      swing: 0, swingAngle: 0, gather: 0, hurt: 0, eat: 0,
    },
    inventory: emptyInventory(),
    nodes: [],
    structures: [],
    wolves: [],
    particles: [],
    decor: [],
    stats: { gathered: 0, built: 0, wolvesDown: 0, score: 0 },
    rain: 0,
    rainTimer: 18,
    nightSpawned: false,
    gameOver: false,
    won: false,
    message: '',
    messageTimer: 0,
  };

  function reset() {
    state.elapsed = 0;
    state.day = 1;
    state.player.x = WORLD.width / 2;
    state.player.y = WORLD.height / 2;
    state.player.facing = 1;
    state.player.moving = false;
    state.player.hp = PLAYER.maxHp;
    state.player.hunger = PLAYER.maxHunger;
    state.player.swing = 0;
    state.player.gather = 0;
    state.player.hurt = 0;
    state.player.eat = 0;
    state.inventory = emptyInventory();
    state.structures = [];
    state.wolves = [];
    state.particles = [];
    state.stats = { gathered: 0, built: 0, wolvesDown: 0, score: 0 };
    state.rain = 0;
    state.rainTimer = 18;
    state.nightSpawned = false;
    state.gameOver = false;
    state.won = false;
    state.message = 'Gather wood and stone before dark.';
    state.messageTimer = 6;
    state.nodes = [];
    for (const p of scatter(random, 26, 30)) {
      state.nodes.push({ kind: 'tree', x: p.x, y: p.y, hits: NODE_HITS.tree, max: NODE_HITS.tree, respawn: 0, sway: random() * 6 });
    }
    for (const p of scatter(random, 14, 30)) {
      state.nodes.push({ kind: 'rock', x: p.x, y: p.y, hits: NODE_HITS.rock, max: NODE_HITS.rock, respawn: 0, sway: 0 });
    }
    for (const p of scatter(random, 16, 30)) {
      state.nodes.push({ kind: 'bush', x: p.x, y: p.y, hits: NODE_HITS.bush, max: NODE_HITS.bush, respawn: 0, sway: random() * 6 });
    }
    state.decor = scatter(random, 90, 20).map((p) => ({ ...p, kind: random() < 0.6 ? 'flower' : 'tuft', phase: random() * 6 }));
  }

  function nearestNode(maxRange) {
    let best = null;
    let bestD = maxRange;
    for (const node of state.nodes) {
      if (node.hits <= 0) continue;
      const d = distance(state.player.x, state.player.y, node.x, node.y);
      if (d < bestD) { best = node; bestD = d; }
    }
    return best;
  }

  function nearestCampfire(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const s of state.structures) {
      if (s.kind !== 'campfire') continue;
      const d = distance(x, y, s.x, s.y);
      if (d < bestD) { best = s; bestD = d; }
    }
    return best ? { structure: best, distance: bestD } : null;
  }

  function spawnWolf() {
    const edge = Math.floor(random() * 4);
    const m = WORLD.water + 30;
    const x = edge === 0 ? m : edge === 1 ? WORLD.width - m : range(random, m, WORLD.width - m);
    const y = edge === 2 ? m : edge === 3 ? WORLD.height - m : range(random, m, WORLD.height - m);
    state.wolves.push({ x, y, hp: WOLF.maxHp, bite: 0, flash: 0, howl: random() * 2 });
  }

  function gather() {
    const node = nearestNode(PLAYER.gatherRange);
    if (!node) return 0;
    state.player.gather = PLAYER.gatherCooldown;
    node.hits -= 1;
    const yieldMap = NODE_YIELD[node.kind];
    for (const [item, amount] of Object.entries(yieldMap)) addItem(state.inventory, item, amount);
    state.stats.gathered += 1;
    state.stats.score += 5;
    state.particles.push({ x: node.x, y: node.y - 20, vx: range(random, -30, 30), vy: -40, life: 0.5, max: 0.5, kind: 'leaf' });
    if (node.hits <= 0) {
      node.respawn = NODE.respawnSeconds;
      if (node.kind === 'bush') addItem(state.inventory, 'fiber', 1);
      else addItem(state.inventory, node.kind === 'tree' ? 'wood' : 'stone', 1);
    }
    return EVENT_GATHER;
  }

  function build(kind) {
    const recipe = RECIPES[kind];
    if (!recipe || !canAfford(state.inventory, recipe)) return EVENT_DENIED;
    payFor(state.inventory, recipe);
    const px = state.player.x + state.player.facing * 44;
    const py = state.player.y + 30;
    state.structures.push({ kind, x: clamp(px, WORLD.water + 40, WORLD.width - WORLD.water - 40), y: clamp(py, WORLD.water + 40, WORLD.height - WORLD.water - 40), hp: 100, flame: random() * 6 });
    state.stats.built += 1;
    state.stats.score += 25;
    state.message = kind === 'campfire' ? 'Campfire lit. Wolves keep their distance.' : kind === 'fence' ? 'Fence raised. It slows the wolves.' : 'Shelter built. Rest near it to heal.';
    state.messageTimer = 4;
    return EVENT_BUILD;
  }

  function eat() {
    if (state.inventory.berry <= 0 || state.player.hunger >= PLAYER.maxHunger) return EVENT_DENIED;
    state.inventory.berry -= 1;
    state.player.hunger = Math.min(PLAYER.maxHunger, state.player.hunger + 28);
    state.player.hp = Math.min(PLAYER.maxHp, state.player.hp + 6);
    state.player.eat = 0.5;
    return EVENT_EAT;
  }

  function swing() {
    if (state.player.swing > 0) return 0;
    state.player.swing = PLAYER.swingCooldown;
    state.player.swingAngle = Math.atan2(0, state.player.facing);
    let events = 0;
    for (const wolf of [...state.wolves]) {
      const d = distance(state.player.x, state.player.y, wolf.x, wolf.y);
      if (d > PLAYER.swingRange + WOLF.radius) continue;
      const angle = Math.atan2(wolf.y - state.player.y, wolf.x - state.player.x);
      const facing = state.player.facing >= 0 ? 0 : Math.PI;
      let diff = Math.abs(angle - facing);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      if (diff > PLAYER.swingArc) continue;
      wolf.hp -= PLAYER.swingDamage;
      wolf.flash = 0.25;
      const push = 90;
      wolf.x += Math.cos(angle) * push * 0.3;
      wolf.y += Math.sin(angle) * push * 0.3;
      if (wolf.hp <= 0) {
        state.wolves.splice(state.wolves.indexOf(wolf), 1);
        addItem(state.inventory, 'meat', WOLF.meatDrop);
        addItem(state.inventory, 'pelt', WOLF.peltDrop);
        state.stats.wolvesDown += 1;
        state.stats.score += 50;
        events |= EVENT_WOLF_DOWN;
      }
    }
    return events;
  }

  function step(dt, input) {
    if (state.gameOver || state.won) return 0;
    let events = 0;
    const beforeDay = state.day;
    state.elapsed += dt;
    state.day = Math.floor(state.elapsed / DAY_LENGTH) + 1;
    if (state.day !== beforeDay) {
      events |= EVENT_DAY;
      state.message = `Day ${state.day}. ${state.day > WIN_DAYS ? 'You did it.' : 'Gather, build, survive the night.'}`;
      state.messageTimer = 5;
      state.nightSpawned = false;
    }
    if (state.elapsed >= WIN_DAYS * DAY_LENGTH && !state.won) {
      state.won = true;
      state.stats.score += 100 * WIN_DAYS;
      return EVENT_WIN;
    }

    const p = state.player;
    if (p.swing > 0) p.swing -= dt;
    if (p.gather > 0) p.gather -= dt;
    if (p.hurt > 0) p.hurt -= dt;
    if (p.eat > 0) p.eat -= dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;

    const len = Math.hypot(input.dx, input.dy);
    p.moving = len > 0.1;
    if (p.moving) {
      const nx = p.x + (input.dx / (len || 1)) * PLAYER.speed * dt;
      const ny = p.y + (input.dy / (len || 1)) * PLAYER.speed * dt;
      p.x = clamp(nx, WORLD.water + 24, WORLD.width - WORLD.water - 24);
      p.y = clamp(ny, WORLD.water + 24, WORLD.height - WORLD.water - 24);
      if (Math.abs(input.dx) > 0.1) p.facing = input.dx > 0 ? 1 : -1;
      for (const node of state.nodes) {
        if (node.hits <= 0) continue;
        const d = distance(p.x, p.y, node.x, node.y);
        if (d < 34) {
          const push = 34 - d;
          p.x += ((p.x - node.x) / (d || 1)) * push;
          p.y += ((p.y - node.y) / (d || 1)) * push;
        }
      }
    }

    const nearShelter = state.structures.some((s) => s.kind === 'shelter' && distance(p.x, p.y, s.x, s.y) < 110);
    p.hunger = Math.max(0, p.hunger - PLAYER.hungerPerSecond * (nearShelter ? 0.5 : 1) * dt);
    if (p.hunger <= 0) p.hp -= PLAYER.starvePerSecond * dt;
    if (nearShelter && p.hp < PLAYER.maxHp) p.hp = Math.min(PLAYER.maxHp, p.hp + 3 * dt);
    const fire = nearestCampfire(p.x, p.y);
    if (fire && fire.distance < 140 && p.hp < PLAYER.maxHp) p.hp = Math.min(PLAYER.maxHp, p.hp + 1.5 * dt);

    if (input.gather && p.gather <= 0) events |= gather();
    if (input.build) events |= build(input.build);
    if (input.eat && p.eat <= 0) events |= eat();
    if (input.attack) events |= swing();

    for (const node of state.nodes) {
      if (node.hits <= 0 && node.respawn > 0) {
        node.respawn -= dt;
        if (node.respawn <= 0) node.hits = NODE_HITS[node.kind];
      }
    }

    const night = isNightAt(state.elapsed);
    if (night && !state.nightSpawned) {
      state.nightSpawned = true;
      const count = Math.min(1 + state.day, 4);
      for (let i = 0; i < count; i += 1) spawnWolf();
      state.message = 'Night falls. Wolves are coming.';
      state.messageTimer = 5;
    }

    const hurt = updateWolves(state, dt, random);
    if (hurt) {
      if (p.hurt <= 0) {
        p.hp -= WOLF.biteDamage;
        p.hurt = PLAYER.hurtCooldown;
        events |= EVENT_HURT;
      }
    }
    if (p.hp <= 0) {
      p.hp = 0;
      state.gameOver = true;
      return events | EVENT_OVER;
    }

    state.rainTimer -= dt;
    if (state.rainTimer <= 0) {
      state.rain = random() < 0.3 ? range(random, 0.4, 0.9) : 0;
      state.rainTimer = range(random, 18, 30);
    }
    for (const part of [...state.particles]) {
      part.life -= dt;
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      if (part.life <= 0) state.particles.splice(state.particles.indexOf(part), 1);
    }
    return events;
  }

  reset();
  return { state, reset, step, nearestNode, nearestCampfire, spawnWolf, daylightAt: () => daylightAt(state.elapsed), isNight: () => isNightAt(state.elapsed) };
}
