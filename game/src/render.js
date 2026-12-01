// Emberfall Isle, painted: water and grass, trees and campfires, wolves
// with red eyes at night, and a HUD in the same art as the world.
import { DAY_LENGTH, PALETTE, VIEW, WOLF, WORLD } from './config.js';
import { ITEM_COLOR, ITEM_LABEL, listRecipes, recipeCostText } from './crafting.js';
import { daylightAt } from './world.js';
import { healthFraction, hungerFraction, swingProgress } from './player.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_WIN = 4;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, fraction, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  if (fraction > 0) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, fraction)), h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    canvas.width = VIEW.width;
    canvas.height = VIEW.height;
  }
  resize();

  function camera(state) {
    const p = state.player;
    return {
      x: Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2)),
      y: Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2)),
    };
  }

  function drawWorld(state, cam, time) {
    const daylight = daylightAt(state.elapsed);
    ctx.fillStyle = PALETTE.waterDeep;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.waterShallow;
    for (let i = 0; i < 5; i += 1) {
      const wy = ((time * 12 + i * 90) % 260) - 40;
      ctx.globalAlpha = 0.18;
      ctx.fillRect(0, wy - cam.y * 0.2, VIEW.width, 3);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.sand;
    ctx.fillRect(WORLD.water - cam.x, WORLD.water - cam.y, WORLD.width - WORLD.water * 2, WORLD.height - WORLD.water * 2);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(WORLD.water + 34 - cam.x, WORLD.water + 34 - cam.y, WORLD.width - (WORLD.water + 34) * 2, WORLD.height - (WORLD.water + 34) * 2);
    ctx.fillStyle = PALETTE.grassDark;
    for (let gx = 0; gx < 12; gx += 1) {
      for (let gy = 0; gy < 8; gy += 1) {
        if ((gx * 7 + gy * 13) % 5 !== 0) continue;
        ctx.beginPath();
        ctx.ellipse(WORLD.water + 80 + gx * 140 - cam.x, WORLD.water + 80 + gy * 130 - cam.y, 62, 34, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const d of state.decor) {
      const x = d.x - cam.x;
      const y = d.y - cam.y;
      if (x < -20 || x > VIEW.width + 20 || y < -20 || y > VIEW.height + 20) continue;
      if (d.kind === 'flower') {
        ctx.fillStyle = '#e88bb0';
        ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd23e';
        ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.grassLight;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x - 6, y - 8); ctx.moveTo(x, y); ctx.lineTo(x, y - 10); ctx.moveTo(x + 4, y); ctx.lineTo(x + 6, y - 8); ctx.stroke();
      }
    }
    const sorted = [];
    for (const n of state.nodes) sorted.push({ kind: 'node', obj: n, y: n.y });
    for (const s of state.structures) sorted.push({ kind: 'structure', obj: s, y: s.y });
    for (const w of state.wolves) sorted.push({ kind: 'wolf', obj: w, y: w.y });
    sorted.push({ kind: 'player', obj: state.player, y: state.player.y });
    sorted.sort((a, b) => a.y - b.y);
    for (const item of sorted) {
      if (item.kind === 'node') drawNode(item.obj, cam, time);
      if (item.kind === 'structure') drawStructure(item.obj, cam, time);
      if (item.kind === 'wolf') drawWolf(item.obj, cam);
      if (item.kind === 'player') drawPlayer(state, cam, time);
    }
    for (const part of state.particles) {
      ctx.fillStyle = part.kind === 'leaf' ? '#7ed957' : '#ffd23e';
      ctx.globalAlpha = Math.max(0, part.life / part.max);
      ctx.fillRect(part.x - cam.x - 3, part.y - cam.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;
    if (state.rain > 0) {
      ctx.strokeStyle = 'rgba(180, 210, 235, 0.5)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 40; i += 1) {
        const rx = ((i * 173 + time * 300) % VIEW.width);
        const ry = ((i * 97 + time * 520) % VIEW.height);
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 14); ctx.stroke();
      }
    }
    const night = 1 - daylight;
    if (night > 0.05) {
      ctx.fillStyle = `rgba(8, 12, 42, ${0.62 * night})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 40; i += 1) {
        const sx = (i * 211) % VIEW.width;
        const sy = (i * 137) % VIEW.height;
        ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(time + i));
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
      glow(state.player.x - cam.x, state.player.y - cam.y, 150, `rgba(255, 190, 90, ${0.35 * night + 0.12})`);
      for (const s of state.structures) {
        if (s.kind === 'campfire') glow(s.x - cam.x, s.y - cam.y, 190, `rgba(255, 140, 40, ${0.5 * night + 0.2})`);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  function glow(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 8, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  function drawNode(node, cam, time) {
    const x = node.x - cam.x;
    const y = node.y - cam.y;
    if (x < -60 || x > VIEW.width + 60 || y < -80 || y > VIEW.height + 60) return;
    ctx.globalAlpha = node.hits <= 0 ? 0.35 : 1;
    if (node.kind === 'tree') {
      const sway = Math.sin(time * 1.2 + node.sway) * 3;
      ctx.fillStyle = PALETTE.treeTrunk;
      ctx.fillRect(x - 5, y - 18, 10, 26);
      ctx.fillStyle = PALETTE.treeLeaf;
      ctx.beginPath(); ctx.arc(x + sway, y - 34, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.treeLeafLight;
      ctx.beginPath(); ctx.arc(x + sway - 10, y - 42, 16, 0, Math.PI * 2); ctx.fill();
    } else if (node.kind === 'rock') {
      ctx.fillStyle = PALETTE.rockDark;
      ctx.beginPath(); ctx.ellipse(x, y - 2, 24, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.rock;
      ctx.beginPath(); ctx.ellipse(x - 4, y - 6, 16, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b9bec6';
      ctx.beginPath(); ctx.ellipse(x - 8, y - 10, 7, 4, -0.4, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#3f7d3a';
      ctx.beginPath(); ctx.arc(x, y - 6, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.berry;
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath(); ctx.arc(x - 10 + i * 5, y - 12 + (i % 2) * 8, 3.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (node.hits > 0 && node.hits < node.max) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x - 16, y - 58, 32, 5);
      ctx.fillStyle = '#7ed957';
      ctx.fillRect(x - 15, y - 57, 30 * (node.hits / node.max), 3);
    }
  }

  function drawStructure(s, cam, time) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (s.kind === 'campfire') {
      ctx.fillStyle = '#6e737a';
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * 18, y + Math.sin(a) * 10, 5, 0, Math.PI * 2); ctx.fill();
      }
      const flick = Math.sin(time * 9 + s.flame) * 4;
      ctx.fillStyle = PALETTE.fire;
      ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.quadraticCurveTo(x + flick, y - 34, x, y - 26 - flick); ctx.quadraticCurveTo(x - flick, y - 30, x + 12, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath(); ctx.arc(x, y - 10, 7, 0, Math.PI * 2); ctx.fill();
    } else if (s.kind === 'fence') {
      ctx.strokeStyle = '#8a6a3e';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 26, y); ctx.lineTo(x + 26, y); ctx.stroke();
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x - 28, y - 18, 6, 22);
      ctx.fillRect(x - 3, y - 18, 6, 22);
      ctx.fillRect(x + 22, y - 18, 6, 22);
    } else {
      ctx.fillStyle = '#c98a4a';
      ctx.beginPath(); ctx.moveTo(x - 34, y + 12); ctx.lineTo(x, y - 30); ctx.lineTo(x + 34, y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a3a22';
      ctx.beginPath(); ctx.moveTo(x - 12, y + 12); ctx.lineTo(x, y - 8); ctx.lineTo(x + 12, y + 12); ctx.closePath(); ctx.fill();
    }
  }

  function drawWolf(wolf, cam) {
    const x = wolf.x - cam.x;
    const y = wolf.y - cam.y;
    ctx.fillStyle = wolf.flash > 0 ? '#ff8a7a' : PALETTE.wolf;
    ctx.beginPath(); ctx.ellipse(x, y, 24, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 20, y - 8, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.wolfDark;
    ctx.beginPath(); ctx.moveTo(x + 14, y - 16); ctx.lineTo(x + 18, y - 28); ctx.lineTo(x + 22, y - 16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 24, y - 16); ctx.lineTo(x + 28, y - 28); ctx.lineTo(x + 30, y - 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath(); ctx.arc(x + 23, y - 10, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 28, y - 10, 2.5, 0, Math.PI * 2); ctx.fill();
    if (wolf.hp < WOLF.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x - 18, y - 36, 36, 5);
      ctx.fillStyle = '#e5534b';
      ctx.fillRect(x - 17, y - 35, 34 * (wolf.hp / WOLF.maxHp), 3);
    }
  }

  function drawPlayer(state, cam, time) {
    const p = state.player;
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    const bob = p.moving ? Math.sin(time * 10) * 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(x, y + 16, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.playerCloak;
    ctx.beginPath(); ctx.arc(x, y + bob, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath(); ctx.arc(x, y - 6 + bob, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.playerHat;
    ctx.beginPath(); ctx.ellipse(x, y - 14 + bob, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 7, y - 24 + bob, 14, 10);
    const swing = swingProgress(p);
    if (swing > 0) {
      const a = -0.9 + swing * 2.2;
      const ax = x + Math.cos(a) * 30 * p.facing;
      const ay = y + Math.sin(a) * 30;
      ctx.strokeStyle = '#d8d3c8';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ax, ay); ctx.stroke();
    } else {
      ctx.strokeStyle = '#8a6a3e';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + 14 * p.facing, y + 4); ctx.lineTo(x + 26 * p.facing, y - 12); ctx.stroke();
    }
    if (p.hurt > 0 && Math.floor(time * 12) % 2 === 0) {
      ctx.fillStyle = 'rgba(229, 83, 75, 0.35)';
      ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawHud(state, screen) {
    const p = state.player;
    const dayT = (state.elapsed % DAY_LENGTH) / DAY_LENGTH;
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 16, 14, 560, 64, 12); ctx.fill();
    bar(ctx, 28, 24, 220, 20, healthFraction(p), '#e5534b', `HP ${Math.ceil(p.hp)}`);
    bar(ctx, 28, 48, 220, 20, hungerFraction(p), '#ff9a2e', `Hunger ${Math.ceil(p.hunger)}`);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(`Day ${state.day} / 3`, 268, 34);
    ctx.font = '15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.hudMuted;
    const clock = dayT < 0.08 ? 'Dawn' : dayT < 0.45 ? 'Day' : dayT < 0.62 ? 'Dusk' : 'Night';
    ctx.fillText(`${clock}  •  Score ${state.stats.score}`, 268, 58);
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, VIEW.width - 236, 14, 220, 64, 12); ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
    ctx.fillText(`Wolves down: ${state.stats.wolvesDown}`, VIEW.width - 220, 34);
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText(`Gathered: ${state.stats.gathered}  •  Built: ${state.stats.built}`, VIEW.width - 220, 58);

    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 16, VIEW.height - 92, 560, 76, 12); ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText('INVENTORY', 30, VIEW.height - 74);
    let ix = 30;
    for (const item of ['wood', 'stone', 'berry', 'fiber', 'meat', 'pelt']) {
      ctx.fillStyle = ITEM_COLOR[item];
      ctx.beginPath(); ctx.arc(ix + 10, VIEW.height - 44, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = '13px "Trebuchet MS", sans-serif';
      ctx.fillText(`${ITEM_LABEL[item]} ${state.inventory[item]}`, ix + 24, VIEW.height - 44);
      ix += 92;
    }
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.fillText('WASD move  •  E gather  •  Space / click attack  •  Q eat berry', 30, VIEW.height - 26);

    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, VIEW.width - 330, VIEW.height - 104, 314, 88, 12); ctx.fill();
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillText('BUILD  (spends resources)', VIEW.width - 316, VIEW.height - 86);
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '13px "Trebuchet MS", sans-serif';
    const recipes = listRecipes();
    recipes.forEach((r, i) => {
      ctx.fillText(`[${r.key}] ${r.label}: ${recipeCostText(r)}`, VIEW.width - 316, VIEW.height - 62 + i * 20);
    });

    if (state.messageTimer > 0 && state.message) {
      ctx.fillStyle = 'rgba(16, 24, 20, 0.85)';
      const w = ctx.measureText(state.message).width + 32;
      roundRect(ctx, (VIEW.width - w) / 2, 92, w, 36, 10); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, VIEW.width / 2, 111);
      ctx.textAlign = 'left';
    }
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(8, 12, 20, 0.6)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Paused', VIEW.width / 2, VIEW.height / 2);
      ctx.font = '18px "Trebuchet MS", sans-serif';
      ctx.fillText('Press P to keep playing', VIEW.width / 2, VIEW.height / 2 + 40);
      ctx.textAlign = 'left';
    }
  }

  function drawTitle(state, best) {
    drawWorld(state, camera(state), 12);
    ctx.fillStyle = 'rgba(8, 16, 12, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
    ctx.fillText('EMBERFALL ISLE', VIEW.width / 2, 210);
    ctx.fillStyle = '#f2ead8';
    ctx.font = '24px "Trebuchet MS", sans-serif';
    ctx.fillText('Gather by day. Build a camp. Hold off the wolves by night.', VIEW.width / 2, 258);
    ctx.font = '19px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#cfe3b8';
    ctx.fillText('Survive 3 days to win the isle.', VIEW.width / 2, 296);
    ctx.fillStyle = 'rgba(16, 24, 20, 0.8)';
    roundRect(ctx, VIEW.width / 2 - 320, 340, 640, 150, 14); ctx.fill();
    ctx.fillStyle = '#f2ead8';
    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillText('WASD / Arrows — move      E — gather wood, stone, berries', VIEW.width / 2, 380);
    ctx.fillText('Space / Click — swing axe      1 / 2 / 3 — build campfire, fence, shelter', VIEW.width / 2, 414);
    ctx.fillText('Q — eat a berry      P — pause', VIEW.width / 2, 448);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillText('Press Enter or click to start', VIEW.width / 2, 550);
    if (best > 0) {
      ctx.fillStyle = '#cfe3b8';
      ctx.font = '17px "Trebuchet MS", sans-serif';
      ctx.fillText(`Best so far: survived ${best} day${best === 1 ? '' : 's'}`, VIEW.width / 2, 590);
    }
    ctx.textAlign = 'left';
  }

  function drawEnd(state, best, won) {
    drawWorld(state, camera(state), 20);
    ctx.fillStyle = 'rgba(8, 12, 20, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#ffd23e' : '#ff8a7a';
    ctx.font = 'bold 56px "Trebuchet MS", sans-serif';
    ctx.fillText(won ? 'YOU SURVIVED THE ISLE' : 'THE ISLE CLAIMS ANOTHER KEEPER', VIEW.width / 2, 260);
    ctx.fillStyle = '#f2ead8';
    ctx.font = '22px "Trebuchet MS", sans-serif';
    ctx.fillText(`Days survived: ${state.day}   •   Score: ${state.stats.score}`, VIEW.width / 2, 320);
    ctx.fillText(`Gathered ${state.stats.gathered}   •   Built ${state.stats.built}   •   Wolves down ${state.stats.wolvesDown}`, VIEW.width / 2, 356);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('Press Enter to play again', VIEW.width / 2, 430);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, time) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    if (screen === SCREEN_TITLE) { drawTitle(state, best); return; }
    if (screen === SCREEN_OVER || screen === SCREEN_WIN) { drawEnd(state, best, screen === SCREEN_WIN); return; }
    drawWorld(state, camera(state), time);
    drawHud(state, screen);
  }

  return { draw };
}
