'use strict';

const { StateStore } = require('./state');
const components = require('./components');

/**
 * Per-screen interaction coordinator. The app forwards optional touch phases
 * (1=down, 2=move, 3=up) from ctx.onTouch and calls beginFrame from ctx.loop.
 * Recorder.target remains the authoritative activation path for touch/controller.
 */
class MaterialUI {
    constructor(options) {
        const o = options || {};
        this.states = new StateStore();
        this.rects = new Map();
        this.ripples = new Map();
        this.now = 0;
        this.pressedKey = null;
        this.pointer = { x: 0, y: 0, down: false };
        this.rippleDuration = o.rippleDuration || 420;
    }
    beginFrame(now) { this.now = typeof now === 'number' ? now : Date.now(); }
    getState(key) { return this.states.get(key); }
    setState(key, patch) { return this.states.set(key, patch); }
    setFocused(key) {
        this.states.items.forEach((value, id) => {
            if (value.focused) this.states.set(id, { focused: id === String(key) });
        });
        if (key != null) this.states.set(key, { focused: true });
    }
    register(key, rect, activate) {
        const id = String(key);
        this.rects.set(id, { x: rect.x, y: rect.y, w: rect.w, h: rect.h, activate });
    }
    pointerEvent(phase, x, y) {
        this.pointer.x = x; this.pointer.y = y;
        const hit = Array.from(this.rects.entries()).reverse().find((entry) => {
            const r = entry[1]; return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
        });
        if (phase === 1) {
            this.pointer.down = true;
            this.pressedKey = hit ? hit[0] : null;
            if (hit) this.states.set(hit[0], { pressed: true });
        } else if (phase === 2 && this.pointer.down) {
            if (this.pressedKey) this.states.set(this.pressedKey, { pressed: !!(hit && hit[0] === this.pressedKey) });
        } else if (phase === 3) {
            if (this.pressedKey) this.states.set(this.pressedKey, { pressed: false });
            this.pressedKey = null;
            this.pointer.down = false;
        }
    }
    activate(key, rect, callback) {
        const id = String(key);
        if (!this.states.canActivate(id)) return;
        this.ripples.set(id, { x: this.pointer.x || rect.x + rect.w / 2,
            y: this.pointer.y || rect.y + rect.h / 2, startedAt: this.now, duration: this.rippleDuration });
        callback();
    }
    getRipple(key) {
        const ripple = this.ripples.get(String(key));
        if (ripple && this.now - ripple.startedAt >= ripple.duration) { this.ripples.delete(String(key)); return null; }
        return ripple || null;
    }
    drawButton(cv, theme, rect, props) { components.button(cv, theme, rect, props, this); }
    drawSwitch(cv, theme, rect, props) { components.switchControl(cv, theme, rect, props, this); }
    drawCheckbox(cv, theme, rect, props) { components.checkbox(cv, theme, rect, props, this); }
    drawRadio(cv, theme, rect, props) { components.radio(cv, theme, rect, props, this); }
    drawSegmentedControl(cv, theme, rect, props) { components.segmentedControl(cv, theme, rect, props, this); }
    resetFrame() { this.rects.clear(); }
    destroy() { this.states.clear(); this.rects.clear(); this.ripples.clear(); this.pressedKey = null; }
}

module.exports = { MaterialUI };
