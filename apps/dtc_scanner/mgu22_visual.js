'use strict';

const G = require('./kit/gauges');
const { withAlpha } = require('./kit/canvas');

function theme(source) {
    const t = Object.assign({}, source);
    const primary = source.accent2 || source.accent || '#a8c7fa';

    // Material 3 dark tonal surface ladder. Semantic vehicle states keep their
    // established source colours; only neutral structural surfaces are remapped.
    t.bg = '#0c1016';
    t.surfaceDim = '#0c1016';
    t.surface = '#141a22';
    t.surfaceBright = '#303b49';
    t.surfaceContainerLowest = '#10151c';
    t.surfaceContainerLow = '#171e27';
    t.surfaceContainer = '#1e2631';
    t.surfaceContainerHigh = '#252f3c';
    t.surfaceContainerHighest = '#303b49';
    t.surfaceVariant = '#303946';
    t.inverseSurface = '#edf1f7';
    t.panelTop = t.surfaceContainerHigh;
    t.panelBottom = t.surfaceContainer;
    t.panelEdge = '#35404d';
    t.track = '#252e39';
    t.tick = '#46515f';
    t.text = source.text || '#edf1f7';
    t.dim = '#b7c1ce';
    t.accent = primary;
    t.accent2 = source.accent || primary;
    t.sel = primary;
    t.selText = '#10151d';
    t.glow = withAlpha(primary, 0.16);
    t.stripes = [primary];
    t.outline = '#46515f';
    t.outlineVariant = '#35404d';
    t.onSurface = t.text;
    t.onSurfaceVariant = t.dim;
    t.primary = primary;
    t.onPrimary = t.selText;
    t.ok = source.ok || '#69d6a0';
    return t;
}

/**
 * Draw one tonal surface. Elevation is deliberately restrained for the fixed
 * MGU canvas: depth comes from offset shadow + tonal fill + hairline outline,
 * never from a large blur or a DOM/CSS layer.
 */
function surface(cv, t, rect, options) {
    const o = options || {};
    const x = Math.round(rect.x), y = Math.round(rect.y);
    const w = Math.round(rect.w), h = Math.round(rect.h);
    if (w <= 0 || h <= 0) return rect;
    const r = Math.max(0, Math.min(o.radius == null ? 16 : o.radius, w / 2, h / 2));
    const elevation = Math.max(0, Math.min(4, o.elevation == null ? 1 : o.elevation));
    const fill = t[o.role || 'surfaceContainer'] || t.surfaceContainer || '#1e2631';
    const edge = o.outline === false ? null : (t[o.outlineRole || 'outlineVariant'] || t.outlineVariant || '#35404d');

    // Do not paint an offset rounded shadow beneath the surface. Its antialiased
    // edge bleeds through the top perimeter and creates a reversed inset contour
    // directly above panel titles on the MGU canvas.
    // Paint the surface once, then draw a true outline. Building the border
    // from two filled rounded rectangles leaves a second antialiased contour
    // where their edge coverages overlap (most visible on large summary cards).
    cv.roundRect(x, y, w, h, r, fill);
    if (edge) cv.strokeRoundRect(x, y, w, h, r, 1, edge);

    // No inset highlight: it produced a second, reversed contour on rounded surfaces.
    if (o.accent) {
        const aw = Math.max(1, Math.min(o.accentWidth || 4, w));
        cv.roundRect(x, y + 2, aw, Math.max(0, h - 4), Math.min(aw / 2, r), o.accent);
    }
    return { x, y, w, h, radius: r, elevation, role: o.role || 'surfaceContainer' };
}

function divider(cv, t, x1, y, x2, options) {
    const o = options || {};
    const color = o.color || t.outlineVariant || t.tick;
    const alpha = o.alpha == null ? 0.72 : o.alpha;
    const thickness = o.thickness || 1;
    cv.fillRect(Math.round(x1), Math.round(y), Math.max(0, Math.round(x2 - x1)), thickness, withAlpha(color, alpha));
}

/** Rounded tonal surface with a restrained lift and an inset outline. */
function panel(cv, t, x, y, w, h, title) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w);
    h = Math.round(h + (y + h >= 500 && cv.extra ? cv.extra : 0));
    const r = Math.min(20, Math.floor(h / 2), Math.floor(w / 2));
    // Panel cards use a clean tonal edge. The 1 px inset outline on this large
    // rounded surface reads as a second, inverted highlight above the title.
    surface(cv, t, { x, y, w, h }, { role: 'surfaceContainer', radius: r, elevation: 0, outline: false });

    if (title) {
        cv.roundRect(x + 16, y + 17, 5, 20, 2.5, t.primary || t.accent);
        cv.text(String(title), x + 32, y + 36, 25, t.onSurface || t.text, { font: 'bold' });
        if (h > 70) divider(cv, t, x + 18, y + 52, x + w - 18, { alpha: 0.55 });
    }
    return { x, y, w, h };
}

/**
 * Parent navigation. Native MGU chrome keeps its original hit-test contract;
 * the software preview uses an expressive selected pill and tonal badges.
 */
function frame(cv, t, tabs, selected, badges) {
    if (cv.chrome) return G.frame(cv, t, tabs, selected, badges);
    G.frame(cv, t, tabs, selected, badges);
    const W = cv.w, H = G.BAR_H || 48, S = t.primary || t.sel || t.accent;
    cv.fillRect(0, 0, W, H, t.bg);
    divider(cv, t, 0, H - 1, W, { alpha: 0.48 });

    const labels = (tabs || []).map(String);
    const rightReserve = (badges || []).filter(Boolean)
        .reduce((sum, b) => sum + cv.textWidth(String(b.text), 16) + 32, 0);
    const left = 16, usable = Math.max(0, W - left * 2 - rightReserve);
    const slot = usable / Math.max(1, labels.length);
    cv.tabRects = [];

    labels.forEach((label, i) => {
        const x = left + i * slot, active = i === selected;
        cv.tabRects.push({ i, x, y: 3, w: slot, h: H - 6 });
        if (active) {
            surface(cv, t, { x: x + 5, y: 4, w: slot - 10, h: H - 8 }, {
                role: 'surfaceContainerHigh', radius: (H - 8) / 2, elevation: 0,
                outlineRole: 'outlineVariant', highlight: false,
            });
            cv.roundRect(x + 5, 4, slot - 10, H - 8, (H - 8) / 2, withAlpha(S, 0.13));
        }
        cv.text(label, x + slot / 2, 29, 20, active ? t.text : t.dim,
            { align: 'center', font: active ? 'bold' : 'label', spacing: 0.1 });
    });

    let bx = W - 16;
    (badges || []).filter(Boolean).slice().reverse().forEach((b) => {
        const label = String(b.text), bw = Math.max(58, cv.textWidth(label, 15) + 26);
        bx -= bw;
        const c = b.color ? (t[b.color] || b.color) : t.warn;
        surface(cv, t, { x: bx, y: 9, w: bw, h: 28 }, {
            role: 'surfaceContainerHigh', radius: 14, elevation: 0,
            outlineRole: 'outlineVariant', highlight: false,
        });
        cv.roundRect(bx, 9, bw, 28, 14, withAlpha(c, 0.12));
        cv.text(label, bx + bw / 2, 28, 15, c, { align: 'center', font: 'bold' });
        bx -= 8;
    });
}

function pill(cv, t, x, y, w, h, label, options) {
    const o = options || {};
    const c = o.color ? (t[o.color] || o.color) : (t.primary || t.accent);
    const r = h / 2;
    cv.roundRect(x, y, w, h, r, withAlpha(c, o.filled == null ? 0.16 : o.filled));
    if (o.outline !== false) cv.strokeRoundRect(x, y, w, h, r, 1, withAlpha(c, 0.38));
    cv.text(G.nameCase(label), x + w / 2, y + h / 2 + (o.size || 16) * 0.35,
        o.size || 16, o.textColor ? (t[o.textColor] || o.textColor) : c,
        { align: 'center', font: 'bold', spacing: 0.15 });
    return w;
}

function button(cv, t, x, y, w, h, label, run, opts, material, invalidate) {
    const o = Object.assign({}, opts || {}, { round: true });
    if (o.key === 'scan' && o.primary === undefined) o.primary = true;
    if (material && cv.own && !o.confirm && !o.glyph && !o.color) {
        const size = h * 0.42;
        if (!w) w = Math.max(h * 2.4, cv.textWidth(String(label), size, { align: 'center', font: 'label', spacing: 0.3 }) + h * 0.9);
        material.drawButton(cv, t, { x, y, w, h }, {
            key: o.key || label,
            label,
            variant: o.primary ? 'filled' : 'tonal',
            radius: 'full',
            disabled: !!o.busy,
            onClick: run ? () => { const result = run(); if (invalidate) invalidate(); return result; } : undefined,
            textSize: size,
        });
        return w;
    }
    return G.button(cv, t, x, y, w, h, label, run, o);
}

module.exports = { theme, surface, divider, panel, frame, pill, button };
