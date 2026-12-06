// The Last Light of Gull Rock — dialogue.
// A typewriter box: lines reveal one character at a time, stay on screen
// when finished, and advance on Enter, Space or a click. Bram the gull is
// the game's memory: what he says depends on what Mira has already done.

export class Dialogue {
  constructor() {
    this.queue = [];      // lines waiting their turn
    this.shown = '';      // the line currently on screen (may be mid-type)
    this.full = '';       // the line being typed, in full
    this.typing = false;
    this.onChange = null; // main.js hooks this to re-render the box
  }

  // Queue one line (or several). A finished line is never cleared by the
  // typewriter itself — it waits for the player to advance it.
  say(text) {
    if (Array.isArray(text)) this.queue.push(...text);
    else this.queue.push(text);
    if (!this.typing && this.shown === '') this._beginNext();
    this._notify();
  }

  _beginNext() {
    const next = this.queue.shift();
    if (next === undefined) {
      this.shown = '';
      this.full = '';
      this.typing = false;
      return;
    }
    this.full = next;
    this.shown = '';
    this.typing = true;
  }

  // One tick of the typewriter. Called from the main loop.
  tick() {
    if (!this.typing) return;
    if (this.shown.length < this.full.length) {
      this.shown = this.full.slice(0, this.shown.length + 2);
      this._notify();
    } else {
      this.typing = false;
      this._notify();
    }
  }

  // Player pressed advance: first press finishes the line, second dismisses
  // it and starts the next queued line. Returns true when a line was showing.
  advance() {
    if (this.shown === '' && !this.typing) return false;
    if (this.typing) {
      this.shown = this.full;
      this.typing = false;
      this._notify();
      return true;
    }
    this.shown = '';
    this.full = '';
    this._beginNext();
    this._notify();
    return true;
  }

  get active() { return this.shown !== '' || this.queue.length > 0; }

  _notify() { if (this.onChange) this.onChange(); }
}

// Bram remembers. Each line is chosen from the flags the game has set so far.
export function bramLine(f) {
  if (f.lampLit) return 'Bram: "The light! The light! Even the storm bows to it, Mira."';
  if (f.oilFilled) return 'Bram: "Oil in the lantern, eh? Now strike the flint and be quick about it."';
  if (f.chestOpen) return 'Bram: "You found my striker. I only borrowed it. For a year. Do not glare at me."';
  if (f.metBram) return 'Bram: "Still here? The Meridian will not wait for your admiring the view."';
  return 'Bram: "Caw. You are the new keeper? The lamp is dark and the Meridian is coming. Hurry."';
}

export const INTRO_LINES = [
  'Mira: "Eight minutes of storm left, and the lamp is cold. The Meridian is out there, blind."',
  'Mira: "Key under the mat, lantern in the cottage, oil in the lamp room. Move, Mira."',
];

export const LAMP_ROOM_LINES = [
  'Mira: "The lamp room. Oil on the shelf, and the great lamp waiting above the sea."',
];
