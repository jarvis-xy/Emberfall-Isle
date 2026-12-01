// Inventory and building: what a resource is worth, what a structure
// costs, and whether the keeper can afford it right now.
import { RECIPES } from './config.js';

export const ITEMS = ['wood', 'stone', 'berry', 'fiber', 'meat', 'pelt'];
export const ITEM_LABEL = {
  wood: 'Wood',
  stone: 'Stone',
  berry: 'Berry',
  fiber: 'Fiber',
  meat: 'Meat',
  pelt: 'Pelt',
};
export const ITEM_COLOR = {
  wood: '#b07a3e',
  stone: '#9aa0a8',
  berry: '#d94f5c',
  fiber: '#c9b458',
  meat: '#c96a4a',
  pelt: '#7a6a58',
};

export function emptyInventory() {
  return { wood: 0, stone: 0, berry: 0, fiber: 0, meat: 0, pelt: 0 };
}

export function addItem(inventory, item, amount) {
  inventory[item] = (inventory[item] ?? 0) + amount;
}

export function canAfford(inventory, recipe) {
  return Object.entries(recipe).every(([item, cost]) => {
    if (item === 'label' || item === 'key') return true;
    return (inventory[item] ?? 0) >= cost;
  });
}

export function payFor(inventory, recipe) {
  for (const [item, cost] of Object.entries(recipe)) {
    if (item === 'label' || item === 'key') continue;
    inventory[item] -= cost;
  }
}

export function recipeCostText(recipe) {
  return Object.entries(recipe)
    .filter(([item]) => item in ITEM_LABEL)
    .map(([item, cost]) => `${cost} ${ITEM_LABEL[item]}`)
    .join(' + ');
}

export function listRecipes() {
  return Object.entries(RECIPES).map(([kind, recipe]) => ({ kind, ...recipe }));
}
