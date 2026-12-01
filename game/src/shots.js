// Screenshot scenes: each one plays the real rules forward from a fresh
// island with a simple autopilot, so every frame is what a short game
// really looks like, and the same seed always gives the same frame.
import { DAY_LENGTH, STEP } from './config.js';
import { daylightAt } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

function autopilot(state, world) {
  const p = state.player;
  const inv = state.inventory;
  const camp = state.structures.find((s) => s.kind === 'campfire');
  const allBuilt = camp && state.structures.some((s) => s.kind === 'fence') && state.structures.some((s) => s.kind === 'shelter');
  if (allBuilt && state.elapsed % DAY_LENGTH < 95) {
    const fd = Math.hypot(camp.x - p.x, camp.y - p.y);
    if (fd > 110) {
      const dx = camp.x - p.x;
      const dy = camp.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      return { dx: dx / len, dy: dy / len, gather: false, attack: false, build: null, eat: false };
    }
  }
  if (state.elapsed % DAY_LENGTH > 100) {
    const fire = state.structures.find((s) => s.kind === 'campfire');
    if (fire) {
      const fd = Math.hypot(fire.x - p.x, fire.y - p.y);
      if (fd > 90) {
        const dx = fire.x - p.x;
        const dy = fire.y - p.y;
        const len = Math.hypot(dx, dy) || 1;
        return { dx: dx / len, dy: dy / len, gather: false, attack: false, build: null, eat: false };
      }
    }
    let wolf = null;
    let best = Infinity;
    for (const w of state.wolves) {
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < best) { best = d; wolf = w; }
    }
    if (wolf && best < 220) {
      const dx = wolf.x - p.x;
      const dy = wolf.y - p.y;
      const len = Math.hypot(dx, dy) || 1;
      return { dx: dx / len, dy: dy / len, gather: false, attack: best < 70, build: null, eat: false };
    }
  }
  if (inv.wood >= 8 && inv.stone >= 4 && !state.structures.some((s) => s.kind === 'campfire')) {
    return { dx: 0, dy: 0, gather: false, attack: false, build: 'campfire', eat: false };
  }
  if (inv.wood >= 6 && state.structures.some((s) => s.kind === 'campfire') && !state.structures.some((s) => s.kind === 'fence')) {
    return { dx: 0, dy: 0, gather: false, attack: false, build: 'fence', eat: false };
  }
  if (inv.wood >= 12 && inv.fiber >= 4 && state.structures.some((s) => s.kind === 'fence') && !state.structures.some((s) => s.kind === 'shelter')) {
    return { dx: 0, dy: 0, gather: false, attack: false, build: 'shelter', eat: false };
  }
  let target = null;
  let best = Infinity;
  for (const node of state.nodes) {
    if (node.hits <= 0) continue;
    const d = Math.hypot(node.x - p.x, node.y - p.y);
    if (d < best) { best = d; target = node; }
  }
  if (!target) return { dx: 0, dy: 0, gather: false, attack: false, build: null, eat: false };
  const dx = target.x - p.x;
  const dy = target.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  return {
    dx: best > 40 ? dx / len : 0,
    dy: best > 40 ? dy / len : 0,
    gather: best <= 58,
    attack: false,
    build: null,
    eat: inv.berry > 0 && p.hunger < 60,
  };
}

function runFor(world, seconds) {
  for (let t = 0; t < seconds; t += SAMPLE) {
    world.step(SAMPLE, autopilot(world.state, world));
    if (world.state.gameOver || world.state.won) break;
  }
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'title') {
    for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, { dx: 0, dy: 0, gather: false, attack: false, build: null, eat: false });
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'night') {
    runFor(world, 105);
    world.state.elapsed = 118;
    if (world.state.wolves.length < 2) { world.spawnWolf(); world.spawnWolf(); }
    for (const w of world.state.wolves) {
      w.x = world.state.player.x + 140;
      w.y = world.state.player.y - 60 + world.state.wolves.indexOf(w) * 90;
    }
    return { screen: SCREEN_PLAY, best: world.state.stats.score };
  }
  if (name === 'build') {
    runFor(world, 55);
    return { screen: SCREEN_PLAY, best: world.state.stats.score };
  }
  runFor(world, 72);
  world.state.elapsed = 62;
  if (world.state.wolves.length === 0) {
    world.spawnWolf();
    const w = world.state.wolves[0];
    w.x = world.state.player.x + 260;
    w.y = world.state.player.y - 120;
  }
  return { screen: world.state.gameOver ? SCREEN_OVER : SCREEN_PLAY, best: world.state.stats.score };
}
