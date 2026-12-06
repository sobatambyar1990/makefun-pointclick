// The Last Light of Gull Rock — every pixel is painted here in canvas 2D.
// No image files ship with the game. draw(ctx, g, t) paints the scene Mira
// is standing in; t is seconds since the game booted, for the beam, the sea
// and the rain. Rain uses a seeded generator so screenshots are stable.

import { VIEW_W, VIEW_H, PALETTE as P, STORM_SECONDS } from './config.js';
import { hotspotsFor } from './world.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function rect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

// ---- sky, sea, land -------------------------------------------------------

function drawSky(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, 460);
  grad.addColorStop(0, P.skyTop);
  grad.addColorStop(0.55, P.skyMid);
  grad.addColorStop(1, P.skyLow);
  rect(ctx, 0, 0, VIEW_W, 470, grad);
  // Stars, only high up where the dusk is still dark.
  const rnd = mulberry32(7);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * VIEW_W;
    const y = rnd() * 220;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i));
    ctx.globalAlpha = tw * 0.9;
    circle(ctx, x, y, rnd() * 1.6 + 0.6, '#f5edd0');
  }
  ctx.globalAlpha = 1;
  // Moon and its halo.
  circle(ctx, 1120, 110, 54, 'rgba(245, 237, 208, 0.12)');
  circle(ctx, 1120, 110, 38, '#f5edd0');
  circle(ctx, 1108, 100, 7, '#ddd2ac');
  circle(ctx, 1132, 122, 5, '#ddd2ac');
  // Slow clouds.
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + t * 6) % (VIEW_W + 320)) - 160;
    const cy = 70 + i * 46;
    ellipse(ctx, cx, cy, 120, 22, '#5c6a8c');
    ellipse(ctx, cx + 70, cy + 8, 90, 18, '#5c6a8c');
  }
  ctx.globalAlpha = 1;
}

function drawSea(ctx, t, shipProgress) {
  const grad = ctx.createLinearGradient(0, 430, 0, 640);
  grad.addColorStop(0, P.seaLight);
  grad.addColorStop(1, P.seaDeep);
  rect(ctx, 0, 430, VIEW_W, 210, grad);
  // Rolling wave lines.
  ctx.strokeStyle = 'rgba(180, 210, 235, 0.28)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const y = 455 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const yy = y + Math.sin(x * 0.02 + t * 1.6 + row * 2.1) * 5;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  drawShip(ctx, shipProgress, t);
}

// The Meridian sails the open water between the gull's rock and the
// lighthouse, closing in as the storm timer runs down.
function drawShip(ctx, progress, t) {
  const x = 990 - progress * 280;
  const y = 470 + Math.sin(t * 1.1) * 3;
  ctx.save();
  ctx.translate(x, y);
  // Hull.
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.moveTo(-70, 0); ctx.lineTo(70, 0); ctx.lineTo(52, 22); ctx.lineTo(-52, 22);
  ctx.closePath(); ctx.fill();
  // Two masts, sails reefed for the storm.
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(-34, -72, 5, 72);
  ctx.fillRect(28, -60, 5, 60);
  ctx.fillStyle = '#cbb98f';
  ctx.beginPath();
  ctx.moveTo(-34, -72); ctx.lineTo(-6, -46); ctx.lineTo(-34, -40);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(28, -60); ctx.lineTo(52, -38); ctx.lineTo(28, -34);
  ctx.closePath(); ctx.fill();
  // A single lamp in the stern — the ship is blind without ours.
  circle(ctx, 58, -6, 4, '#ffd98a');
  ctx.restore();
}

function drawIsland(ctx) {
  // Rocky island the cottage and lighthouse stand on.
  ctx.fillStyle = P.rock;
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.quadraticCurveTo(300, 585, 640, 620);
  ctx.quadraticCurveTo(980, 655, VIEW_W, 615);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath(); ctx.fill();
  // Grass tufts and sand at the water's edge.
  ctx.fillStyle = P.grass;
  for (let i = 0; i < 26; i++) {
    const x = (i * 53 + 31) % VIEW_W;
    const y = 628 + ((i * 37) % 40);
    ellipse(ctx, x, y, 26, 7, P.grass);
  }
  ctx.fillStyle = P.sand;
  ctx.fillRect(0, 668, VIEW_W, 26);
}

// ---- buildings ------------------------------------------------------------

function drawCottage(ctx, g) {
  const x = 330, y = 500;
  // Walls and roof.
  rect(ctx, x, y, 260, 140, P.cottageWall);
  ctx.fillStyle = P.cottageRoof;
  ctx.beginPath();
  ctx.moveTo(x - 18, y); ctx.lineTo(x + 130, y - 84); ctx.lineTo(x + 278, y);
  ctx.closePath(); ctx.fill();
  // Chimney with a wisp of smoke.
  rect(ctx, x + 196, y - 96, 26, 52, '#6e6258');
  ctx.globalAlpha = 0.45;
  circle(ctx, x + 209, y - 112, 9, '#aab2c0');
  circle(ctx, x + 218, y - 128, 12, '#aab2c0');
  ctx.globalAlpha = 1;
  // Door with the doormat in front of it.
  rect(ctx, x + 108, y + 62, 52, 78, P.cottageDoor);
  circle(ctx, x + 152, y + 100, 3, P.gold);
  ellipse(ctx, x + 134, y + 146, 44, 9, '#7a5c38');
  // Window — warm when the lantern is still inside.
  const lit = !g.inv.has('lantern');
  rect(ctx, x + 28, y + 38, 56, 52, lit ? '#ffd98a' : '#2c3a4a');
  ctx.strokeStyle = P.cottageDoor;
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 28, y + 38, 56, 52);
  ctx.beginPath();
  ctx.moveTo(x + 56, y + 38); ctx.lineTo(x + 56, y + 90);
  ctx.moveTo(x + 28, y + 64); ctx.lineTo(x + 84, y + 64);
  ctx.stroke();
  // The old chest beside the cottage.
  const cx = 640, cy = 640;
  ctx.fillStyle = '#5a3d22';
  ctx.fillRect(cx - 34, cy - 30, 68, 34);
  ctx.fillStyle = '#7a5432';
  ctx.fillRect(cx - 34, cy - 30, 68, 10);
  ctx.fillStyle = P.gold;
  ctx.fillRect(cx - 5, cy - 34, 10, 12);
  if (g.flags.chestOpen) {
    ctx.fillStyle = '#3a2812';
    ctx.fillRect(cx - 30, cy - 52, 60, 20);
    ctx.fillStyle = '#ffd98a';
    circle(ctx, cx, cy - 44, 4, '#ffd98a');
  }
  // Brass telescope on its tripod.
  ctx.strokeStyle = '#2e2118';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(800, 640); ctx.lineTo(786, 596);
  ctx.moveTo(800, 640); ctx.lineTo(814, 596);
  ctx.moveTo(800, 640); ctx.lineTo(800, 592);
  ctx.stroke();
  ctx.save();
  ctx.translate(800, 592);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#b08d3e';
  ctx.fillRect(-6, -34, 66, 12);
  circle(ctx, 64, -28, 9, '#d8c49a');
  ctx.restore();
  // Rowboat at the water's edge.
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.ellipse(185, 668, 62, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(150, 656, 70, 6);
}

function drawLighthouse(ctx, g, t) {
  const x = 1065;
  // Tapered tower, red and white bands.
  const bands = [P.lighthouseWhite, P.lighthouseRed, P.lighthouseWhite, P.lighthouseRed, P.lighthouseWhite];
  for (let i = 0; i < 5; i++) {
    const y0 = 480 - i * 62;
    const w0 = 84 - i * 9;
    const w1 = 84 - (i + 1) * 9;
    ctx.fillStyle = bands[i];
    ctx.beginPath();
    ctx.moveTo(x - w0 / 2, y0);
    ctx.lineTo(x + w0 / 2, y0);
    ctx.lineTo(x + w1 / 2, y0 - 62);
    ctx.lineTo(x - w1 / 2, y0 - 62);
    ctx.closePath(); ctx.fill();
  }
  // Lamp room: glass, cap, and the light itself once lit.
  const lampY = 168;
  rect(ctx, x - 34, lampY - 8, 68, 44, '#20242e');
  if (g.flags.lampLit) {
    circle(ctx, x, lampY + 14, 26, 'rgba(255, 236, 160, 0.9)');
    circle(ctx, x, lampY + 14, 14, '#fff6cf');
  } else {
    circle(ctx, x, lampY + 14, 12, '#3a3f4a');
  }
  ctx.fillStyle = '#20242e';
  ctx.beginPath();
  ctx.moveTo(x - 40, lampY - 8); ctx.lineTo(x, lampY - 34); ctx.lineTo(x + 40, lampY - 8);
  ctx.closePath(); ctx.fill();
  // Door at the base.
  rect(ctx, x - 24, 596, 48, 52, P.cottageDoor);
  circle(ctx, x + 16, 622, 3, P.gold);
  // The rotating beam, only once the lamp burns.
  if (g.flags.lampLit) {
    const ang = t * 0.7;
    ctx.save();
    ctx.translate(x, lampY + 14);
    ctx.rotate(ang);
    const beam = ctx.createLinearGradient(0, 0, 620, 0);
    beam.addColorStop(0, 'rgba(255, 236, 160, 0.5)');
    beam.addColorStop(1, 'rgba(255, 236, 160, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(620, -64); ctx.lineTo(620, 64); ctx.lineTo(0, 14);
    ctx.closePath(); ctx.fill();
    ctx.rotate(Math.PI);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(620, -64); ctx.lineTo(620, 64); ctx.lineTo(0, 14);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

// Bram, perched on his rock, watching everything.
function drawGull(ctx, t) {
  const x = 905, y = 452 + Math.sin(t * 0.9) * 2;
  ctx.fillStyle = '#6e6258';
  ctx.beginPath();
  ctx.ellipse(x, 486, 46, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, x - 8, y, 15, '#e8e4da');
  circle(ctx, x + 8, y + 2, 12, '#e8e4da');
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 2); ctx.lineTo(x + 30, y + 2); ctx.lineTo(x + 18, y + 6);
  ctx.closePath(); ctx.fill();
  circle(ctx, x + 4, y - 4, 2.5, '#10141f');
  ctx.strokeStyle = '#d8d2c0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 12); ctx.lineTo(x - 2, 486);
  ctx.moveTo(x + 6, y + 12); ctx.lineTo(x + 6, 486);
  ctx.stroke();
}

// Mira, the keeper: cloak, hair, and the lantern she carries once she has it.
function drawMira(ctx, g, t) {
  const m = g.mira;
  const bob = m.walking ? Math.abs(Math.sin(t * 9)) * 5 : Math.sin(t * 1.4) * 1.5;
  const x = m.x;
  const y = m.y - bob;
  // Soft shadow on the ground.
  ellipse(ctx, m.x, m.y + 4, 22, 6, 'rgba(0, 0, 0, 0.35)');
  // Lantern glow first, so Mira stands inside it.
  if (g.inv.has('lantern') && !g.flags.lampLit) {
    const glow = ctx.createRadialGradient(x + 26, y - 26, 4, x + 26, y - 26, 70);
    glow.addColorStop(0, 'rgba(255, 216, 138, 0.4)');
    glow.addColorStop(1, 'rgba(255, 216, 138, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 44, y - 96, 140, 140);
  }
  // Cloak.
  ctx.fillStyle = '#274b63';
  ctx.beginPath();
  ctx.moveTo(x - 15, y - 46); ctx.lineTo(x + 15, y - 46);
  ctx.lineTo(x + 20, y); ctx.lineTo(x - 20, y);
  ctx.closePath(); ctx.fill();
  // Head and hair.
  circle(ctx, x, y - 56, 12, '#e8b98a');
  ctx.fillStyle = '#3a2418';
  ctx.beginPath();
  ctx.arc(x, y - 58, 12, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 12, y - 58, 5, 22);
  // The hand lantern.
  if (g.inv.has('lantern')) {
    ctx.strokeStyle = '#20242e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 18, y - 34, 14, 18);
    circle(ctx, x + 25, y - 25, 5, '#ffd98a');
  }
}

// ---- lamp room ------------------------------------------------------------

function drawLampRoom(ctx, g, t) {
  // Stone walls, warm when the lamp burns.
  const warm = g.flags.lampLit;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, warm ? '#6b4a2a' : '#2e3440');
  grad.addColorStop(1, warm ? '#3a2a18' : '#1c2029');
  rect(ctx, 0, 0, VIEW_W, VIEW_H, grad);
  // Flagstones.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 640 + i * 28); ctx.lineTo(VIEW_W, 640 + i * 28);
    ctx.stroke();
  }
  // The great lamp, centre stage.
  const lx = 640, ly = 430;
  if (warm) {
    const glow = ctx.createRadialGradient(lx, ly - 40, 20, lx, ly - 40, 320);
    glow.addColorStop(0, 'rgba(255, 220, 140, 0.5)');
    glow.addColorStop(1, 'rgba(255, 220, 140, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 320, ly - 360, 640, 640);
  }
  ctx.fillStyle = '#20242e';
  ctx.fillRect(lx - 70, ly + 40, 140, 18);
  ctx.fillRect(lx - 12, ly - 130, 24, 190);
  circle(ctx, lx, ly - 40, 58, warm ? 'rgba(255, 236, 160, 0.95)' : 'rgba(120, 140, 170, 0.25)');
  ctx.strokeStyle = '#10141f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(lx, ly - 40, 58, 0, Math.PI * 2);
  ctx.stroke();
  if (warm) circle(ctx, lx, ly - 40, 26, '#fff6cf');
  else if (g.flags.oilFilled) circle(ctx, lx, ly - 40, 18, 'rgba(200, 170, 90, 0.5)');
  // Shelf with the oil can, left wall.
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(230, 470, 150, 12);
  if (!g.inv.has('oil') && !g.flags.oilFilled) {
    ctx.fillStyle = '#7a6a4a';
    ctx.fillRect(285, 420, 44, 50);
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(300, 402, 14, 20);
  }
  ctx.fillStyle = '#8a7a5a';
  ctx.fillRect(240, 440, 30, 30);
  // Porthole, right wall: the sea and the Meridian beyond.
  circle(ctx, 1010, 350, 64, '#16283e');
  ctx.strokeStyle = '#6b5a3a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(1010, 350, 64, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(180, 210, 235, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(958, 366); ctx.lineTo(1062, 358);
  ctx.stroke();
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.moveTo(990, 372); ctx.lineTo(1030, 372); ctx.lineTo(1022, 382); ctx.lineTo(998, 382);
  ctx.closePath(); ctx.fill();
  // Winding stairs down, far left.
  ctx.fillStyle = '#3a2f24';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(120 + i * 18, 620 - i * 16, 90 - i * 10, 12);
  }
  drawMira(ctx, g, t);
}

// ---- rain, rings, vignette -------------------------------------------------

function drawRain(ctx, g, t) {
  const rnd = mulberry32(g.seed || 1);
  const drops = [];
  for (let i = 0; i < 90; i++) {
    drops.push({ x: rnd() * VIEW_W, y: rnd() * VIEW_H, len: 14 + rnd() * 14, sp: 480 + rnd() * 260 });
  }
  ctx.strokeStyle = 'rgba(190, 205, 225, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const d of drops) {
    const y = (d.y + t * d.sp) % VIEW_H;
    ctx.moveTo(d.x, y);
    ctx.lineTo(d.x - 4, y + d.len);
  }
  ctx.stroke();
}

function drawHotspotRings(ctx, g, t) {
  const pulse = 0.55 + 0.35 * Math.sin(t * 3);
  for (const h of hotspotsFor(g.scene)) {
    const hovered = g.hover === h.id;
    ctx.globalAlpha = hovered ? 0.95 : pulse * 0.7;
    ctx.strokeStyle = P.gold;
    ctx.lineWidth = hovered ? 4 : 2.5;
    ctx.beginPath();
    ctx.ellipse(h.x, h.y, h.r * 0.8, h.r * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (hovered) {
      ctx.beginPath();
      ctx.arc(h.x, h.y - 46, 10, 0, Math.PI * 2);
      ctx.fillStyle = P.gold;
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawVignette(ctx) {
  const grad = ctx.createRadialGradient(
    VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45,
    VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// ---- entry point -----------------------------------------------------------

export function draw(ctx, g, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (g.scene === 'lamp') {
    drawLampRoom(ctx, g, t);
  } else {
    const progress = 1 - g.timeLeft / STORM_SECONDS;
    drawSky(ctx, t);
    drawSea(ctx, t, progress);
    drawIsland(ctx);
    drawCottage(ctx, g);
    drawLighthouse(ctx, g, t);
    drawGull(ctx, t);
    drawMira(ctx, g, t);
    drawRain(ctx, g, t);
  }
  drawHotspotRings(ctx, g, t);
  drawVignette(ctx);
}
