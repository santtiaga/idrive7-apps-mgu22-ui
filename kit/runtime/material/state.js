'use strict';

/**
 * Small, renderer-independent interaction state store.
 * A component owns a stable key and updates only its interaction state.
 * Disabled is authoritative: disabled controls cannot be pressed, hovered or focused.
 */
const FLAGS = Object.freeze(['pressed', 'focused', 'selected', 'disabled', 'hovered']);

function empty() { return { pressed: false, focused: false, selected: false, disabled: false, hovered: false }; }
function normalize(input) {
    const s = empty();
    FLAGS.forEach((k) => { s[k] = !!(input && input[k]); });
    if (s.disabled) { s.pressed = false; s.focused = false; s.hovered = false; }
    return s;
}
function visualState(s) {
    if (s.disabled) return 'disabled';
    if (s.pressed) return 'pressed';
    if (s.focused) return 'focused';
    if (s.hovered) return 'hovered';
    if (s.selected) return 'selected';
    return 'enabled';
}
class StateStore {
    constructor() { this.items = new Map(); }
    get(key) { return Object.assign(empty(), this.items.get(String(key)) || {}); }
    set(key, patch) {
        const id = String(key), next = normalize(Object.assign(this.get(id), patch || {}));
        this.items.set(id, next);
        return Object.assign({}, next);
    }
    reset(key) { this.items.delete(String(key)); }
    clear() { this.items.clear(); }
    state(key) { return visualState(this.get(key)); }
    canActivate(key) { return !this.get(key).disabled; }
}
module.exports = { FLAGS, StateStore, normalize, visualState };
