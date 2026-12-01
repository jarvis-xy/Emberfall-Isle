// The keeper: a small set of helpers the renderer and the world share,
// so the player's look and reach are defined once, in one place.
import { PLAYER } from './config.js';

export function keeperName() {
  return 'Ember Keeper';
}

export function swingProgress(player) {
  if (player.swing <= 0) return 0;
  return 1 - player.swing / PLAYER.swingCooldown;
}

export function isSwinging(player) {
  return player.swing > 0;
}

export function healthFraction(player) {
  return player.hp / PLAYER.maxHp;
}

export function hungerFraction(player) {
  return player.hunger / PLAYER.maxHunger;
}
