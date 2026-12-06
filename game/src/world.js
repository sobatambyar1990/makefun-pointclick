// The Last Light of Gull Rock — the world: every hotspot and what it does.
// A hotspot is { id, x, y, r, label, use }. x/y is where Mira walks to;
// the ring is drawn a little above it. `use(g)` runs when Mira arrives and
// may change flags, the inventory, the scene or the dialogue. The whole
// puzzle chain lives here, so a headless test can drive it with a plain
// mock of the game state: doormat -> key, chest -> flint, window -> lantern,
// shelf -> oil, lamp (+oil) -> filled, lamp (+flint) -> lit -> won.

import { bramLine } from './dialogue.js';
import { sounds } from './audio.js';

function shoreHotspots() {
  return [
    {
      id: 'doormat', x: 470, y: 648, r: 46,
      label: () => 'Worn doormat',
      use(g) {
        if (g.inv.has('key')) return g.say('Nothing else under the mat — just damp straw.');
        g.inv.add('key');
        sounds.pickup();
        g.say('Under the mat — the brass key, right where the old keeper left it.');
      },
    },
    {
      id: 'chest', x: 640, y: 640, r: 52,
      label: (g) => (g.flags.chestOpen ? 'Open chest' : 'Old sea chest'),
      use(g) {
        if (g.flags.chestOpen) return g.say('Empty now, apart from a gull feather and the smell of salt.');
        if (!g.inv.has('key')) return g.say('Locked tight, and the lock is older than I am. The brass key must fit it.');
        g.flags.chestOpen = true;
        g.inv.add('flint');
        sounds.unlock();
        g.say('The key turns. Inside: a flint striker, still sharp. Bram has been hoarding again.');
      },
    },
    {
      id: 'window', x: 415, y: 545, r: 48,
      label: () => 'Cottage window',
      use(g) {
        if (g.inv.has('lantern')) return g.say('The cottage window glows faintly. Everything useful is already in my hands.');
        g.inv.add('lantern');
        sounds.pickup();
        g.say('There — the oil lantern, hanging by the window. Glass intact, wick trimmed.');
      },
    },
    {
      id: 'gull', x: 905, y: 470, r: 50,
      label: () => 'Bram the gull',
      use(g) {
        sounds.squawk();
        g.say(bramLine(g.flags));
        g.flags.metBram = true;
      },
    },
    {
      id: 'telescope', x: 800, y: 615, r: 48,
      label: () => 'Brass telescope',
      use(g) {
        if (g.flags.sawShip) return g.say('Through the glass: the Meridian, closer with every wave. No time to admire it.');
        g.flags.sawShip = true;
        g.say('The Meridian, sails reefed, running straight for the rocks. Eight minutes, maybe less.');
      },
    },
    {
      id: 'door', x: 1065, y: 650, r: 54,
      label: () => 'Lighthouse door',
      use(g) {
        sounds.door();
        g.openScene('lamp');
        g.say('The lamp room. Oil on the shelf, and the great lamp waiting above the sea.');
      },
    },
    {
      id: 'boat', x: 185, y: 665, r: 50,
      label: () => 'Rowboat',
      use(g) {
        g.say('The rowboat bobs against its rope. No — the lamp is the rescue. The boat can wait.');
      },
    },
  ];
}

function lampRoomHotspots() {
  return [
    {
      id: 'lamp', x: 640, y: 430, r: 70,
      label: (g) => (g.flags.lampLit ? 'Burning lamp' : 'The great lamp'),
      use(g) {
        if (g.flags.lampLit) return g.say('The beam turns, steady and bright. Gull Rock shines again.');
        if (!g.inv.has('lantern')) {
          return g.say('The great lamp stands dark, its wick bare. I need the oil lantern from the cottage first.');
        }
        if (!g.flags.oilFilled) {
          if (!g.inv.has('oil')) return g.say('The lamp is dry as bone. The oil can is on the shelf over there.');
          g.flags.oilFilled = true;
          g.inv.remove('oil');
          sounds.pickup();
          return g.say('Oil glugs into the lamp. Now — one spark, and we are saved.');
        }
        if (!g.inv.has('flint')) return g.say('The wick is oiled and ready. Now a spark — I need the flint striker.');
        g.flags.lampLit = true;
        g.flags.won = true;
        sounds.spark();
        sounds.fanfare();
        g.say('The flint catches — the lamp roars alive! The Meridian is safe. Gull Rock shines again.');
      },
    },
    {
      id: 'oilcan', x: 305, y: 430, r: 50,
      label: () => 'Shelf with oil can',
      use(g) {
        if (g.inv.has('oil')) return g.say('The shelf holds only rags and spare wicks now.');
        g.inv.add('oil');
        sounds.pickup();
        g.say('The oil can — full, and sloshing. Enough for one long night.');
      },
    },
    {
      id: 'stairs', x: 180, y: 660, r: 50,
      label: () => 'Winding stairs down',
      use(g) {
        sounds.door();
        g.openScene('shore');
        g.say('Back outside. The storm has not waited for me.');
      },
    },
    {
      id: 'porthole', x: 1010, y: 350, r: 48,
      label: () => 'Porthole',
      use(g) {
        g.say('Through the porthole: the Meridian, a black shape on grey water, coming on fast.');
      },
    },
  ];
}

// The hotspots of the scene Mira is standing in right now.
export function hotspotsFor(scene) {
  return scene === 'lamp' ? lampRoomHotspots() : shoreHotspots();
}

// Find the hotspot under a point (logical 1280x800 coords), if any.
export function hotspotAt(scene, x, y) {
  return hotspotsFor(scene).find((h) => {
    const dx = x - h.x;
    const dy = y - h.y;
    return dx * dx + dy * dy <= h.r * h.r;
  }) ?? null;
}
