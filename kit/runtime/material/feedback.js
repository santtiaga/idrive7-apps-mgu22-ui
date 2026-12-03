'use strict';

const { clamp, radius } = require('./shape');

/**
 * Touch feedback renderer. It uses only Recorder primitives and frame timestamps
 * supplied by the app; no timers, DOM or independent render loop.
 */
function drawStateLayer(cv, rect, state, color, alpha) {
    const a = alpha == null ? ({ pressed: 0.16, focused: 0.12, hovered: 0.08, selected: 0.08, disabled: 0 }[state] || 0) : alpha;
    if (a <= 0) return;
    cv.roundRect(rect.x, rect.y, rect.w, rect.h, radius(rect.r == null ? 'medium' : rect.r, rect), color + hexByte(a));
}
function hexByte(a) { return Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, '0'); }

/** Rounded-rectangle focus indicator, kept outside the component's fill. */
function drawFocusRing(cv, rect, color, width) {
    const inset = Math.max(1, (width || 2) / 2);
    cv.strokeRoundRect(rect.x + inset, rect.y + inset, Math.max(0, rect.w - inset * 2),
        Math.max(0, rect.h - inset * 2), radius(rect.r == null ? 'medium' : rect.r, rect),
        width || 2, color);
}

/** Draw a bounded ripple, clipped to the component's rectangular hit bounds. */
function drawRipple(cv, rect, ripple, now, color) {
    if (!ripple) return false;
    const duration = ripple.duration || 420;
    const p = clamp((now - ripple.startedAt) / duration, 0, 1);
    if (p >= 1) return false;
    const maxR = Math.sqrt(rect.w * rect.w + rect.h * rect.h) * 0.58;
    const r = Math.max(1, maxR * (1 - Math.pow(1 - p, 3)));
    const alpha = 0.20 * (1 - p);
    if (cv.clip) cv.clip(rect.x, rect.y, rect.w, rect.h);
    cv.circle(ripple.x, ripple.y, r, color + hexByte(alpha));
    if (cv.noclip) cv.noclip();
    return true;
}

/** Press scale interpolation token, returned for geometry interpolation by components. */
function pressScale(progress) { return 1 - 0.025 * clamp(progress, 0, 1); }

module.exports = { drawStateLayer, drawFocusRing, drawRipple, pressScale };
