'use strict';

const { clamp } = require('./shape');

const EASING = Object.freeze({
    linear: (t) => t,
    standard: (t) => t * t * (3 - 2 * t),
    emphasized: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    emphasizedDecelerate: (t) => 1 - Math.pow(1 - t, 3),
    decelerate: (t) => 1 - Math.pow(1 - t, 2),
    accelerate: (t) => t * t,
});

/** Stateless tween sample: callers pass elapsed time from their existing frame loop. */
function tween(from, to, elapsedMs, durationMs, easing) {
    const p = durationMs <= 0 ? 1 : clamp(elapsedMs / durationMs, 0, 1);
    const fn = typeof easing === 'function' ? easing : EASING[easing || 'standard'];
    return from + (to - from) * (fn || EASING.standard)(p);
}

/**
 * Critically damped spring. update(dtSeconds) is deterministic and has no timer.
 * Large frame gaps are subdivided to keep integration stable on the software renderer.
 */
class Spring {
    constructor(value, options) {
        const o = options || {};
        this.value = value || 0;
        this.velocity = 0;
        this.target = this.value;
        this.frequency = Math.max(1, o.frequency || 18);
        this.epsilon = Math.max(0.00001, o.epsilon || 0.001);
    }
    setTarget(value) { this.target = value; return this; }
    snap(value) { this.value = value; this.target = value; this.velocity = 0; return this.value; }
    update(dtSeconds) {
        let remaining = clamp(dtSeconds || 0, 0, 0.25);
        const w = this.frequency;
        while (remaining > 0) {
            const dt = Math.min(remaining, 1 / 120);
            const acceleration = w * w * (this.target - this.value) - 2 * w * this.velocity;
            this.velocity += acceleration * dt;
            this.value += this.velocity * dt;
            remaining -= dt;
        }
        if (Math.abs(this.target - this.value) < this.epsilon && Math.abs(this.velocity) < this.epsilon) {
            this.value = this.target;
            this.velocity = 0;
        }
        return this.value;
    }
    get settled() { return this.value === this.target && this.velocity === 0; }
}

/** Interpolate numeric geometry fields without mutating either input object. */
function morph(from, to, progress) {
    const p = clamp(progress, 0, 1), out = {};
    const keys = new Set(Object.keys(from || {}).concat(Object.keys(to || {})));
    keys.forEach((key) => {
        const a = from && from[key], b = to && to[key];
        out[key] = typeof a === 'number' && typeof b === 'number' ? a + (b - a) * p : (p < 1 ? a : b);
    });
    return out;
}

module.exports = { EASING, tween, Spring, morph };
