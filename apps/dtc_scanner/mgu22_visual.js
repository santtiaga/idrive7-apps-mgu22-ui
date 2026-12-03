'use strict';

/**
 * DTC Scanner visual system: Material 3 Expressive principles adapted to the
 * fixed 1600 x 520 MGU canvas and BMW's native HMI.
 *
 * This is a presentation-only layer. It does not own state, navigation,
 * diagnostic transport, storage or hit testing. Buttons still delegate to the
 * kit so confirmation, controller focus and touch targets remain unchanged.
 *
 * The M3 treatment uses tonal surface roles, expressive rounded geometry,
 * pill-shaped actions/statuses and a clear selected-tab container. It is not
 * an Android Compose runtime and does not claim pixel parity with Google's SDK.
 */
const G = require('./kit/gauges');
const { withAlpha } = require('./kit/canvas');

function theme(source) {
    const t = Object.assign({}, source);
    const primary = source.accent2 || source.accent || '#a8c7fa';

    // Material-style dark color roles. Vehicle warning/error semantics remain
    // sourced from the app's established theme rather than being recoloured.
    t.bg = '#101319';
    t.panelTop = '#1c222c';
    t.panelBottom = '#171d26';
    t.panelEdge = '#343d49';
    t.track = '#2b333f';
    t.tick = '#4b5665';
    t.text = source.text || '#edf1f7';
    t.dim = '#b7c1ce';
    t.accent = primary;
    t.accent2 = source.accent || primary;
    t.sel = primary;
    t.selText = '#10151d';
    t.glow = withAlpha(primary, 0.16);
    t.stripes = [primary];
    t.surface = '#1c222c';
    t.surfaceContainer = '#222a35';
    t.surfaceContainerHigh = '#293341';
    t.surfaceVariant = '#343d49';
    t.outline = '#46515f';
    t.onSurface = t.text;
    t.onSurfaceVariant = t.dim;
    t.primary = primary;
    t.onPrimary = t.selText;
    t.ok = source.ok || '#69d6a0';
    return t;
}

/** Rounded tonal surface with a restrained lift and an inset outline. */
function panel(cv, t, x, y, w, h, title) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w);
    h = Math.round(h + (y + h >= 500 && cv.extra ? cv.extra : 0));
    const r = Math.min(20, Math.floor(h / 2), Math.floor(w / 2));
    const surface = t.surfaceContainer || t.panelTop || '#1c222c';
    const edge = t.outline || t.panelEdge || '#343d49';

    // A soft elevation shadow, tonal body and hairline outline.
    cv.roundRect(x + 1, y + 3, w - 2, h - 1, r, withAlpha('#000000', 0.28));
    cv.roundRect(x, y, w, h, r, edge);
    cv.roundRect(x + 1, y + 1, w - 2, h - 2, Math.max(2, r - 1), surface);
    cv.roundRect(x + 2, y + 2, w - 4, Math.max(2, Math.min(5, h - 4)), Math.max(2, r - 2),
        withAlpha('#ffffff', 0.025));

    if (title) {
        // M3-like title hierarchy: small primary marker, prominent label,
        // tonal divider. Short panels keep their title clear of the content.
        cv.roundRect(x + 16, y + 17, 5, 20, 2.5, t.primary || t.accent);
        cv.text(String(title), x + 32, y + 36, 25, t.onSurface || t.text, { font: 'bold' });
        if (h > 70) cv.fillRect(x + 18, y + 52, w - 36, 1, withAlpha(t.text, 0.09));
    }
    return { x, y, w, h };
}

/**
 * Parent navigation. Native MGU chrome keeps its original hit-test contract;
 * the software preview uses an expressive selected pill and tonal badges.
 */
function frame(cv, t, tabs, selected, badges) {
    if (cv.chrome) return G.frame(cv, t, tabs, selected, badges);
    // Keep the shared frame contract observable to diagnostics/tests and other kit hooks;
    // the expressive pass below repaints this row with the same page indices and hit regions.
    G.frame(cv, t, tabs, selected, badges);
    const W = cv.w, H = G.BAR_H || 48, S = t.primary || t.sel || t.accent;
    cv.fillRect(0, 0, W, H, t.bg);
    cv.fillRect(0, H - 1, W, 1, withAlpha(t.text, 0.10));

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
            cv.roundRect(x + 5, 4, slot - 10, H - 8, (H - 8) / 2, withAlpha(S, 0.22));
            cv.strokeRoundRect(x + 5, 4, slot - 10, H - 8, (H - 8) / 2, 1, withAlpha(S, 0.42));
        }
        cv.text(label, x + slot / 2, 29, 20, active ? t.text : t.dim,
            { align: 'center', font: active ? 'bold' : 'label', spacing: 0.1 });
    });

    let bx = W - 16;
    (badges || []).filter(Boolean).slice().reverse().forEach((b) => {
        const label = String(b.text), bw = Math.max(58, cv.textWidth(label, 15) + 26);
        bx -= bw;
        const c = b.color ? (t[b.color] || b.color) : t.warn;
        cv.roundRect(bx, 9, bw, 28, 14, withAlpha(c, 0.16));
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
    // Confirmation, glyph and custom semantic-colour actions keep the mature
    // kit button path. Ordinary actions use the shared Material component.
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

module.exports = { theme, panel, frame, pill, button };
