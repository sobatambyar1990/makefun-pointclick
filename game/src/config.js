// The Last Light of Gull Rock — shared constants.
// One file holds every number the other modules agree on, so tuning the
// storm, the stage or an item's colour never means hunting through render code.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The Meridian reaches the rocks when this hits zero.
export const STORM_SECONDS = 480;

// Where Mira stands when the game opens, and how fast she walks (px per second).
export const MIRA_START = { x: 470, y: 600 };
export const WALK_SPEED = 260;

// Ground line for the shore scene: Mira's feet stay on or below this y.
export const SHORE_GROUND_Y = 640;

export const PALETTE = {
  skyTop: '#1b2340',
  skyMid: '#3a4a72',
  skyLow: '#c96f3f',
  seaDeep: '#16283e',
  seaLight: '#2c4d6d',
  sand: '#8a6f4d',
  grass: '#4a5d3a',
  cottageWall: '#d8c49a',
  cottageRoof: '#7a3b2e',
  cottageDoor: '#4a3220',
  rock: '#5c5648',
  lighthouseWhite: '#e8e0cc',
  lighthouseRed: '#a03a2c',
  beam: 'rgba(255, 236, 160, 0.55)',
  gold: '#f2c14e',
  ink: '#10141f',
};

// Every thing Mira can carry. `icon` names the little drawing inventory.js makes.
export const ITEMS = {
  key:    { id: 'key',    name: 'Brass Key',    icon: 'key',    blurb: 'Heavy, warm from the cottage. It must fit the old chest.' },
  lantern:{ id: 'lantern',name: 'Oil Lantern',  icon: 'lantern',blurb: 'Glass intact, wick trimmed. It only needs oil and a spark.' },
  flint:  { id: 'flint',  name: 'Flint Striker',icon: 'flint', blurb: 'Steel and flint. One good strike and it throws sparks.' },
  oil:    { id: 'oil',    name: 'Oil Can',      icon: 'oil',   blurb: 'Lamp oil, sloshing full. Enough for one long night.' },
};

export const SHIP_NAME = 'Meridian';
export const KEEPER_NAME = 'Mira';
export const GULL_NAME = 'Bram';
