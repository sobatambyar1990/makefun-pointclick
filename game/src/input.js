// The Last Light of Gull Rock — input: pointer, hover and keyboard.
// The canvas is always 1280x800 logical pixels; the stage is scaled with a
// CSS transform, so every pointer position is converted through the canvas's
// bounding rect. Clicking a hotspot walks Mira there first and only then
// runs the hotspot's action — walking and using answer at once, as a
// point-and-click game should.

import { VIEW_W, VIEW_H, SHORE_GROUND_Y } from './config.js';
import { hotspotAt } from './world.js';
import { sounds } from './audio.js';

function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

export function attachInput(canvas, g) {
  canvas.addEventListener('pointermove', (ev) => {
    const p = toLogical(canvas, ev.clientX, ev.clientY);
    const hit = hotspotAt(g.scene, p.x, p.y);
    g.hover = hit ? hit.id : null;
    g.hoverPos = p;
    canvas.style.cursor = hit ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerleave', () => {
    g.hover = null;
  });

  canvas.addEventListener('pointerdown', (ev) => {
    sounds.allowAudio();
    const p = toLogical(canvas, ev.clientX, ev.clientY);
    // A line on screen eats the click first: advance the dialogue.
    if (g.dialogue.active) {
      g.dialogue.advance();
      return;
    }
    if (g.flags.won || g.flags.lost) return;
    const hit = hotspotAt(g.scene, p.x, p.y);
    if (hit) {
      sounds.click();
      g.walkTo(hit.x, hit.y, () => hit.use(g));
      return;
    }
    // Empty ground: just walk there, staying on the shore's ground line.
    const gy = g.scene === 'lamp' ? Math.min(p.y, 700) : Math.max(p.y, SHORE_GROUND_Y - 40);
    g.walkTo(Math.max(30, Math.min(VIEW_W - 30, p.x)), gy, null);
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      if (g.dialogue.active) {
        ev.preventDefault();
        g.dialogue.advance();
      }
    } else if (ev.key === 'm' || ev.key === 'M') {
      sounds.muted = !sounds.muted;
      if (g.onMute) g.onMute(sounds.muted);
    }
  });
}
