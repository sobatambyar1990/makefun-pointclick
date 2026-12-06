// The Last Light of Gull Rock — the inventory strip.
// A tiny ordered list of item ids. The strip in the DOM is drawn by main.js;
// this class only owns the facts: what Mira carries, in what order, and
// which item (if any) she is holding up to use on something.

import { ITEMS } from './config.js';

export class Inventory {
  constructor() {
    this.list = [];
    this.selected = null; // id of the item held up, or null
  }

  has(id) { return this.list.includes(id); }

  add(id) {
    if (!ITEMS[id]) throw new Error(`unknown item ${id}`);
    if (!this.has(id)) this.list.push(id);
    return this.has(id);
  }

  remove(id) {
    const i = this.list.indexOf(id);
    if (i >= 0) this.list.splice(i, 1);
    if (this.selected === id) this.selected = null;
  }

  // Tap an item in the strip to hold it up; tap it again to put it away.
  toggleSelect(id) {
    if (!this.has(id)) return;
    this.selected = this.selected === id ? null : id;
  }

  names() { return this.list.map((id) => ITEMS[id].name); }
}
