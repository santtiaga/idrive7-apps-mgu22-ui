'use strict';

/**
 * Material Expressive shape and tonal-surface tokens for the MGU22 renderer.
 * Coordinates are logical canvas pixels; components may scale these tokens
 * with their measured bounds. No DOM, CSS, browser APIs or diagnostic state.
 */
const SHAPE = Object.freeze({
    radius: Object.freeze({ none: 0, xs: 4, sm: 8, medium: 12, large: 20, xl: 28, full: 9999 }),
    height: Object.freeze({ compact: 40, standard: 48, large: 56, touch: 64 }),
    inset: Object.freeze({ tight: 8, standard: 12, comfortable: 16, roomy: 24 }),
    stroke: Object.freeze({ hairline: 1, standard: 1.5, emphasis: 2 }),
});

const SURFACE_ROLES = Object.freeze([
    'surface', 'surfaceDim', 'surfaceBright', 'surfaceContainerLowest',
    'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh',
    'surfaceContainerHighest', 'surfaceVariant', 'inverseSurface',
]);

const FALLBACK_SURFACES = Object.freeze({
    surface: '#171d26', surfaceDim: '#101319', surfaceBright: '#293341',
    surfaceContainerLowest: '#0d1117', surfaceContainerLow: '#1c222c',
    surfaceContainer: '#222a35', surfaceContainerHigh: '#293341',
    surfaceContainerHighest: '#343d49', surfaceVariant: '#343d49',
    inverseSurface: '#edf1f7',
});

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function radius(name, bounds) {
    const value = typeof name === 'number' ? name : SHAPE.radius[name] == null ? SHAPE.radius.medium : SHAPE.radius[name];
    if (!bounds) return value;
    return Math.max(0, Math.min(value, bounds.w / 2, bounds.h / 2));
}
function surface(theme, role) {
    const t = theme || {};
    const legacy = {
        surface: t.bg, surfaceDim: t.bg, surfaceBright: t.panelTop,
        surfaceContainerLowest: t.bg, surfaceContainerLow: t.panelBottom,
        surfaceContainer: t.panelBottom, surfaceContainerHigh: t.panelTop,
        surfaceContainerHighest: t.panelTop, surfaceVariant: t.track,
        inverseSurface: t.text,
    };
    return t[role] || legacy[role] || FALLBACK_SURFACES[role] || FALLBACK_SURFACES.surfaceContainer;
}
function tonalPalette(theme) {
    const out = {};
    SURFACE_ROLES.forEach((role) => { out[role] = surface(theme, role); });
    return out;
}
/** Interpolate two scalar radii; useful for shape morphs during component state changes. */
function morphRadius(from, to, progress, bounds) {
    return radius(radius(from) + (radius(to) - radius(from)) * clamp(progress, 0, 1), bounds);
}

module.exports = { SHAPE, SURFACE_ROLES, FALLBACK_SURFACES, clamp, radius, surface, tonalPalette, morphRadius };
