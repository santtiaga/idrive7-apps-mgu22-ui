'use strict';

const { StateStore } = require('./state');
const { Spring } = require('./motion');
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
        this.lastFrameAt = null;
        this.pressSprings = new Map();
        this.pressedKey = null;
        this.pointer = { x: 0, y: 0, down: false };
        this.rippleDuration = o.rippleDuration || 420;\n        this.onError = typeof o.onError === 'function' ? o.onError : null;
    }
    beginFrame(now) {
        this.now = typeof now === 'number' ? now : Date.now();
        const dt = this.lastFrameAt == null ? 0 : Math.max(0, Math.min(0.05, (this.now - this.lastFrameAt) / 1000));
        this.lastFrameAt = this.now;
        this.pressSprings.forEach((spring) => spring.update(dt));
    }
    /** True while a spring or ripple still needs another rendered frame. */
    hasActiveEffects() {
        let active = false;
        this.pressSprings.forEach((spring) => { if (!spring.settled) active = true; });
        this.ripples.forEach((ripple, key) => {
            if (this.now - ripple.startedAt >= ripple.duration) this.ripples.delete(key);
            else active = true;
        });
        return active;
    }
    pressProgress(key) {
        const spring = this.pressSprings.get(String(key));
        return spring ? spring.value : 0;
    }
    animate(key, target, initial) {
        const id = 'value:' + String(key);
        let spring = this.pressSprings.get(id);
        if (!spring) { spring = new Spring(initial == null ? target : initial, { frequency: 16 }); this.pressSprings.set(id, spring); }
        spring.setTarget(target);
        return spring.value;
    }
    _pressSpring(key) {
        const id = String(key);
        let spring = this.pressSprings.get(id);
        if (!spring) { spring = new Spring(0, { frequency: 24 }); this.pressSprings.set(id, spring); }
        return spring;
    }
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
            if (hit) { this.states.set(hit[0], { pressed: true }); this._pressSpring(hit[0]).setTarget(1); }
        } else if (phase === 2 && this.pointer.down) {
            if (this.pressedKey) { const active = !!(hit && hit[0] === this.pressedKey); this.states.set(this.pressedKey, { pressed: active }); this._pressSpring(this.pressedKey).setTarget(active ? 1 : 0); }
        } else if (phase === 3) {
            const key = this.pressedKey;
            const item = key && this.rects.get(key);
            const activate = !!(item && hit && hit[0] === key);
            if (key) { this.states.set(key, { pressed: false }); this._pressSpring(key).setTarget(0); }
            this.pressedKey = null;
            this.pointer.down = false;
            if (activate && item.activate) {
                this.activationPoint = { x, y };
                try {\n                    const result = item.activate();\n                    if (result && typeof result.then === 'function') result.catch((error) => {\n                        if (this.onError) this.onError(error);\n                        else if (typeof console !== 'undefined' && console.error) console.error('Material UI action', error);\n                    });\n                } finally { this.activationPoint = null; }
            }
            return !!key;
        }
        return phase === 1 ? !!hit : !!this.pressedKey;
    }
    activate(key, rect, callback) {
        const id = String(key);
        if (!this.states.canActivate(id)) return;
        const point = this.activationPoint || { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
        this.ripples.set(id, { x: point.x, y: point.y, startedAt: this.now, duration: this.rippleDuration });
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
    destroy() { this.states.clear(); this.rects.clear(); this.ripples.clear(); this.pressSprings.clear(); this.pressedKey = null; this.lastFrameAt = null; }
}

module.exports = { MaterialUI };
