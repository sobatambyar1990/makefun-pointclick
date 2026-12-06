// The Last Light of Gull Rock — boot, loop, state and DOM sync.
// Owns the game state object `g` that world.js, render.js and input.js all
// share, runs the frame loop, counts the storm down, and keeps the DOM
// overlays (objective, timer, inventory strip, dialogue box, tooltip,
// win/lose banner) in step with the canvas.

import { VIEW_W, VIEW_H, STORM_SECONDS, MIRA_START, WALK_SPEED, ITEMS } from './config.js';
import { Dialogue, INTRO_LINES, bramLine } from './dialogue.js';
import { Inventory } from './inventory.js';
import { hotspotsFor } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { sounds } from './audio.js';

const $ = (id) => document.getElementById(id);

function freshState() {
  return {
    scene: 'shore',
    flags: { metBram: false, chestOpen: false, sawShip: false, oilFilled: false, lampLit: false, won: false, lost: false },
    inv: new Inventory(),
    dialogue: new Dialogue(),
    mira: { x: MIRA_START.x, y: MIRA_START.y, tx: MIRA_START.x, ty: MIRA_START.y, walking: false },
    timeLeft: STORM_SECONDS,
    frozen: false, // ?shot= presets freeze the storm so screenshots are stable
    hover: null,
    hoverPos: null,
    seed: 1,
    onArrive: null,
    onMute: null,
  };
}

const g = freshState();

// Helpers the world and input modules call back into.
g.say = (text) => g.dialogue.say(text);
g.walkTo = (x, y, onArrive) => {
  g.mira.tx = x;
  g.mira.ty = y;
  g.mira.walking = true;
  g.onArrive = onArrive;
};
g.openScene = (name) => {
  g.scene = name;
  g.hover = null;
  if (name === 'lamp') {
    g.mira.x = 250; g.mira.y = 640;
    g.mira.tx = 250; g.mira.ty = 640;
  } else {
    g.mira.x = 1065; g.mira.y = 650;
    g.mira.tx = 1065; g.mira.ty = 650;
  }
  g.mira.walking = false;
  g.onArrive = null;
};

// ---- ?shot= presets: frozen, real game states for the screenshots ---------

function applyShot(name) {
  g.frozen = true;
  g.timeLeft = STORM_SECONDS;
  if (name === 'start') {
    g.inv.add('key');
    g.inv.add('lantern');
    g.mira.x = 470; g.mira.y = 600;
    g.mira.tx = 470; g.mira.ty = 600;
    g.say(INTRO_LINES[0]);
  } else if (name === 'play') {
    g.flags.chestOpen = true;
    g.flags.metBram = true;
    g.inv.add('key');
    g.inv.add('lantern');
    g.inv.add('flint');
    g.mira.x = 820; g.mira.y = 625;
    g.mira.tx = 1065; g.mira.ty = 650;
    g.mira.walking = true;
    g.say(bramLine(g.flags));
  } else if (name === 'room') {
    g.openScene('lamp');
    g.inv.add('lantern');
    g.inv.add('flint');
    g.inv.add('oil');
    g.mira.x = 520; g.mira.y = 640;
    g.mira.tx = 520; g.mira.ty = 640;
    g.say('The oil can is on the shelf — and the great lamp waits above the sea.');
  } else if (name === 'end') {
    g.openScene('lamp');
    g.flags.oilFilled = true;
    g.flags.lampLit = true;
    g.flags.won = true;
    g.inv.add('lantern');
    g.inv.add('flint');
    g.mira.x = 520; g.mira.y = 640;
    g.mira.tx = 520; g.mira.ty = 640;
    g.say('The flint catches — the lamp roars alive! The Meridian is safe. Gull Rock shines again.');
  }
}

// ---- DOM: inventory icons, strip, objective, banner ------------------------

function drawIcon(canvas, itemId) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 48, 48);
  ctx.lineWidth = 3;
  if (itemId === 'key') {
    ctx.strokeStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(16, 24, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(25, 24); ctx.lineTo(42, 24); ctx.moveTo(36, 24); ctx.lineTo(36, 32); ctx.moveTo(42, 24); ctx.lineTo(42, 31); ctx.stroke();
  } else if (itemId === 'lantern') {
    ctx.strokeStyle = '#20242e';
    ctx.strokeRect(15, 12, 18, 26);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(24, 25, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#20242e';
    ctx.beginPath(); ctx.moveTo(19, 12); ctx.quadraticCurveTo(24, 4, 29, 12); ctx.stroke();
  } else if (itemId === 'flint') {
    ctx.fillStyle = '#8a8f96';
    ctx.beginPath(); ctx.moveTo(10, 36); ctx.lineTo(18, 14); ctx.lineTo(34, 12); ctx.lineTo(40, 32); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.moveTo(36, 12); ctx.lineTo(42, 6); ctx.moveTo(40, 14); ctx.lineTo(46, 10); ctx.stroke();
  } else if (itemId === 'oil') {
    ctx.fillStyle = '#7a6a4a';
    ctx.fillRect(12, 16, 24, 24);
    ctx.fillStyle = '#3a2c1c';
    ctx.fillRect(28, 8, 8, 10);
    ctx.fillStyle = '#c8a24a';
    ctx.beginPath(); ctx.arc(24, 28, 6, 0, Math.PI * 2); ctx.fill();
  }
}

let lastStripKey = '';
function syncInventory() {
  const key = JSON.stringify([g.inv.list, g.inv.selected]);
  if (key === lastStripKey) return;
  lastStripKey = key;
  const strip = $('inventory');
  strip.innerHTML = '';
  if (g.inv.list.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'inv-empty';
    empty.textContent = 'Inventory — empty';
    strip.appendChild(empty);
    return;
  }
  for (const id of g.inv.list) {
    const slot = document.createElement('div');
    slot.className = 'inv-slot' + (g.inv.selected === id ? ' selected' : '');
    slot.title = `${ITEMS[id].name} — ${ITEMS[id].blurb}`;
    const cv = document.createElement('canvas');
    cv.width = 48; cv.height = 48;
    drawIcon(cv, id);
    const label = document.createElement('span');
    label.textContent = ITEMS[id].name;
    slot.appendChild(cv);
    slot.appendChild(label);
    slot.addEventListener('click', () => {
      g.inv.toggleSelect(id);
      lastStripKey = '';
      syncInventory();
    });
    strip.appendChild(slot);
  }
}

function objectiveText() {
  const f = g.flags;
  if (f.won) return 'The Meridian is safe. Gull Rock shines again.';
  if (f.lost) return 'The storm took the Meridian. Try again, keeper.';
  if (f.lampLit) return 'The lamp burns!';
  if (f.oilFilled) return 'Strike the flint — light the lamp!';
  if (g.scene === 'lamp') return 'Fill the lamp with oil, then strike the flint.';
  if (f.chestOpen) return 'Take the lantern from the cottage, then climb to the lamp room.';
  if (g.inv.has('key')) return 'Unlock the old chest with the brass key.';
  return 'Find the brass key — check under the doormat.';
}

function formatTime(s) {
  const m = Math.floor(Math.max(0, s) / 60);
  const ss = Math.floor(Math.max(0, s) % 60);
  return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function syncDom() {
  $('objective').textContent = objectiveText();
  const timer = $('timer');
  timer.textContent = `Storm ${formatTime(g.timeLeft)}`;
  timer.classList.toggle('urgent', g.timeLeft <= 60 && !g.flags.won);
  const box = $('dialogue');
  if (g.dialogue.shown) {
    box.style.display = 'block';
    box.textContent = g.dialogue.shown;
  } else {
    box.style.display = 'none';
  }
  const tip = $('tooltip');
  if (g.hover && g.hoverPos) {
    const h = hotspotsFor(g.scene).find((x) => x.id === g.hover);
    if (h) {
      tip.style.display = 'block';
      tip.textContent = h.label(g);
      tip.style.left = `${g.hoverPos.x + 18}px`;
      tip.style.top = `${g.hoverPos.y - 14}px`;
    }
  } else {
    tip.style.display = 'none';
  }
  const banner = $('banner');
  if (g.flags.won) {
    banner.style.display = 'block';
    banner.className = 'banner overlay win';
    $('banner-title').textContent = 'The Light Is Lit';
    $('banner-text').textContent = 'The Meridian turns away from the rocks, safe. Gull Rock shines again — well kept, Mira.';
  } else if (g.flags.lost) {
    banner.style.display = 'block';
    banner.className = 'banner overlay lose';
    $('banner-title').textContent = 'The Storm Wins';
    $('banner-text').textContent = 'The Meridian struck the rocks in the dark. The lamp can still be lit — try again.';
  } else {
    banner.style.display = 'none';
  }
  syncInventory();
}

// ---- main loop --------------------------------------------------------------

const canvas = $('game');
const ctx = canvas.getContext('2d');
let lastT = performance.now();
let typeAcc = 0;
let stepAcc = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  const t = now / 1000;

  // Walk Mira toward her target; run the queued action on arrival.
  const m = g.mira;
  if (m.walking) {
    const dx = m.tx - m.x;
    const dy = m.ty - m.y;
    const dist = Math.hypot(dx, dy);
    const step = WALK_SPEED * dt;
    if (dist <= step) {
      m.x = m.tx; m.y = m.ty;
      m.walking = false;
      const act = g.onArrive;
      g.onArrive = null;
      if (act) act();
    } else {
      m.x += (dx / dist) * step;
      m.y += (dy / dist) * step;
      stepAcc += dt;
      if (stepAcc > 0.34) { stepAcc = 0; sounds.step(); }
    }
  }

  // Typewriter: a couple of characters every ~35 ms.
  typeAcc += dt;
  if (typeAcc > 0.035) {
    typeAcc = 0;
    g.dialogue.tick();
  }

  // The storm clock.
  if (!g.frozen && !g.flags.won && !g.flags.lost) {
    g.timeLeft -= dt;
    if (g.timeLeft <= 0) {
      g.timeLeft = 0;
      g.flags.lost = true;
      sounds.lose();
      g.say('Too late — the Meridian is on the rocks. The lamp can still be lit. Try again.');
    }
  }

  draw(ctx, g, t);
  syncDom();
  requestAnimationFrame(frame);
}

function fitStage() {
  const s = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  $('stage').style.transform = `scale(${s})`;
}

function restart() {
  const keep = g;
  const keepMute = keep.onMute;
  const fresh = freshState();
  Object.assign(keep, fresh, {
    dialogue: keep.dialogue,
    inv: new Inventory(),
    onMute: keepMute,
  });
  keep.dialogue.queue = [];
  keep.dialogue.shown = '';
  keep.dialogue.full = '';
  keep.dialogue.typing = false;
  keep.say = (text) => keep.dialogue.say(text);
  keep.walkTo = g.walkTo;
  keep.openScene = g.openScene;
  lastStripKey = '';
  keep.say(INTRO_LINES[0]);
}

// ---- boot -------------------------------------------------------------------

g.dialogue.onChange = () => syncDom();
g.onMute = (muted) => { $('mute').textContent = muted ? 'Sound: off (M)' : 'Sound: on (M)'; };
$('mute').addEventListener('click', () => {
  sounds.allowAudio();
  sounds.muted = !sounds.muted;
  g.onMute(sounds.muted);
});
$('restart-btn').addEventListener('click', () => restart());
$('dialogue').addEventListener('click', () => g.dialogue.advance());
window.addEventListener('resize', fitStage);
attachInput(canvas, g);

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
if (Number.isFinite(seedParam) && seedParam > 0) g.seed = seedParam;
const shot = params.get('shot');
if (shot) {
  applyShot(shot);
} else {
  g.say(INTRO_LINES);
}

fitStage();
requestAnimationFrame(frame);

// Exposed for the screenshot presets and for debugging in the console.
window.game = { state: g, restart };
