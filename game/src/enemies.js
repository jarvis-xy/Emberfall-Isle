// Wolves: they hunt the keeper at night, circle a campfire instead of
// charging through it, and are slowed by fences they have to push past.
import { WOLF, WORLD } from './config.js';
import { clamp, distance } from './random.js';

export function updateWolves(state, dt, random) {
  const p = state.player;
  const night = state.elapsed % 150 > 93;
  let bitKeeper = false;
  for (const wolf of state.wolves) {
    if (wolf.flash > 0) wolf.flash -= dt;
    if (wolf.bite > 0) wolf.bite -= dt;
    const d = distance(wolf.x, wolf.y, p.x, p.y);
    const fire = state.structures.find((s) => s.kind === 'campfire' && distance(wolf.x, wolf.y, s.x, s.y) < 130);
    let tx = p.x;
    let ty = p.y;
    let speed = night ? WOLF.nightSpeed : WOLF.speed;
    if (fire) {
      const away = Math.atan2(wolf.y - fire.y, wolf.x - fire.x);
      tx = wolf.x + Math.cos(away) * 120;
      ty = wolf.y + Math.sin(away) * 120;
      speed *= 0.55;
    }
    const dx = tx - wolf.x;
    const dy = ty - wolf.y;
    const len = Math.hypot(dx, dy) || 1;
    wolf.x += (dx / len) * speed * dt;
    wolf.y += (dy / len) * speed * dt;
    wolf.x = clamp(wolf.x, WORLD.water + 20, WORLD.width - WORLD.water - 20);
    wolf.y = clamp(wolf.y, WORLD.water + 20, WORLD.height - WORLD.water - 20);
    for (const s of state.structures) {
      if (s.kind !== 'fence') continue;
      const sd = distance(wolf.x, wolf.y, s.x, s.y);
      if (sd < 30) {
        wolf.x += ((wolf.x - s.x) / (sd || 1)) * (30 - sd);
        wolf.y += ((wolf.y - s.y) / (sd || 1)) * (30 - sd);
      }
    }
    if (d < WOLF.radius + 20 && wolf.bite <= 0) {
      wolf.bite = WOLF.biteCooldown;
      bitKeeper = true;
    }
    wolf.howl -= dt;
    if (wolf.howl < -4) wolf.howl = random() * 3;
  }
  if (!night && state.wolves.length > 0 && state.elapsed % 150 < 12) {
    state.wolves.splice(0, state.wolves.length);
  }
  return bitKeeper;
}
