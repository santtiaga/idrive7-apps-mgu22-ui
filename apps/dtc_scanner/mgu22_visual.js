'use strict';

/**
 * DTC Scanner MGU22 visual layer.
 *
 * The research branch establishes the application-surface topology and state
 * boundaries (PanelBasic / SelectionBar / Functionbar). The shared PanelBasic
 * masks and palette values are not currently present as usable extracted assets,
 * so this renderer reproduces the verified layered/faceted structure without
 * claiming pixel-identical OEM textures or inventing registry colours.
 *
 * This module is deliberately presentation-only. It delegates input buttons to
 * the existing gauges implementation and returns the same panel geometry shape.
 */
const G = require('./kit/gauges');
const { withAlpha } = require('./kit/canvas');

function theme(source) {
    const t = Object.assign({}, source);
    // Neutral graphite application surfaces; retain the selected theme's semantic
    // warning/error/temperature colours and its user-selected accent.
    const focus = source.accent2 || source.accent;
    t.bg = '#080a0d';
    t.panelTop = '#15191d';
    t.panelBottom = '#0c1013';
    t.panelEdge = '#30383e';
    t.track = '#252c31';
    t.tick = '#465159';
    t.text = source.text || '#f2f5f6';
    t.dim = '#98a3aa';
    t.accent = focus;
    t.accent2 = focus;
    t.sel = focus;
    t.selText = t.text;
    t.glow = withAlpha(focus, 0.18);
    t.stripes = [focus];
    return t;
}

function panel(cv, t, x, y, w, h, title) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w);
    h = Math.round(h + (y + h >= 500 && cv.extra ? cv.extra : 0));
    const cut = 7;
    const edge = t.panelEdge || '#30383e';
    const body = t.panelTop || '#15191d';
    const inset = '#0d1114';

    // Independent edge, shadow, body and corner facets: a restrained browser
    // equivalent of the recovered PanelBasic mesh composition.
    cv.quad([
        [x + cut, y + 2], [x + w - cut, y + 2],
        [x + w, y + cut + 2], [x + w, y + h - cut],
        [x + w - cut, y + h], [x + cut, y + h],
        [x, y + h - cut], [x, y + cut]
    ], withAlpha('#000000', 0.30));
    cv.quad([
        [x + cut, y], [x + w - cut, y],
        [x + w, y + cut], [x + w, y + h - cut],
        [x + w - cut, y + h], [x + cut, y + h],
        [x, y + h - cut], [x, y + cut]
    ], edge);
    cv.quad([
        [x + cut + 1, y + 1], [x + w - cut - 1, y + 1],
        [x + w - 1, y + cut + 1], [x + w - 1, y + h - cut - 1],
        [x + w - cut - 1, y + h - 1], [x + cut + 1, y + h - 1],
        [x + 1, y + h - cut - 1], [x + 1, y + cut + 1]
    ], body);
    // A quiet inset header surface; the thin divider keeps content hierarchy
    // without turning every data row into a separate card.
    if (title) {
        cv.fillRect(x + 12, y + 52, w - 24, 1, withAlpha('#ffffff', 0.10));
        cv.fillRect(x + 12, y + 1, Math.min(42, w - 24), 2, t.sel || t.accent);
        cv.text(String(title), x + 18, y + 36, 25, t.text, { font: 'bold' });
    } else {
        cv.fillRect(x + 12, y + 1, Math.min(42, w - 24), 2, withAlpha(t.sel || t.accent, 0.65));
    }
    cv.fillRect(x + 2, y + h - 2, w - 4, 1, withAlpha('#000000', 0.22));
    cv.fillRect(x + 2, y + 2, 1, h - 4, withAlpha('#ffffff', 0.035));
    return { x, y, w, h };
}

function frame(cv, t, tabs, selected, badges) {
    // Preserve the renderer's native HMI chrome contract. In software/browser
    // preview, draw a five-item SelectionBar-style parent state.
    if (cv.chrome) return G.frame(cv, t, tabs, selected, badges);
    const W = cv.w, H = G.BAR_H || 48;
    const S = t.sel || t.accent;
    cv.fillRect(0, 0, W, H, t.bg);
    cv.fillRect(0, H - 1, W, 1, withAlpha('#ffffff', 0.13));
    const labels = (tabs || []).map(String);
    const rightReserve = (badges || []).filter(Boolean).reduce((sum, b) => sum + cv.textWidth(String(b.text), 16) + 28, 0);
    const left = 18, usable = Math.max(0, W - left * 2 - rightReserve);
    const slot = usable / Math.max(1, labels.length);
    cv.tabRects = [];
    labels.forEach((label, i) => {
        const x = left + i * slot, active = i === selected;
        cv.tabRects.push({ i, x, y: 0, w: slot, h: H });
        if (active) {
            // Selection belongs to the parent item; icon/label artwork does not swap.
            cv.quad([[x + 2, 5], [x + slot - 2, 5], [x + slot - 7, H - 5], [x + 7, H - 5]],
                withAlpha(S, 0.12));
            cv.fillRect(x + 12, H - 3, slot - 24, 2, S);
        }
        cv.text(label, x + slot / 2, 28, 20, active ? t.text : t.dim,
            { align: 'center', font: active ? 'bold' : 'label', spacing: 0.2 });
        if (i && i < labels.length) cv.fillRect(x, 10, 1, H - 20, withAlpha('#ffffff', 0.07));
    });
    let bx = W - 18;
    (badges || []).filter(Boolean).slice().reverse().forEach((b) => {
        const label = String(b.text), bw = Math.max(54, cv.textWidth(label, 15) + 22);
        bx -= bw;
        cv.quad([[bx + 4, 9], [bx + bw - 4, 9], [bx + bw, 13], [bx + bw, 32],
            [bx + bw - 4, 36], [bx + 4, 36], [bx, 32], [bx, 13]], withAlpha(t.warn, 0.12));
        cv.text(label, bx + bw / 2, 26, 15, t.warn, { align: 'center', font: 'bold' });
        bx -= 8;
    });
}

function pill(cv, t, x, y, w, h, label, options) {
    const o = options || {}, c = o.color ? (t[o.color] || o.color) : t.accent;
    const cut = Math.min(5, Math.floor(h / 4));
    cv.quad([[x + cut, y], [x + w - cut, y], [x + w, y + cut],
        [x + w, y + h - cut], [x + w - cut, y + h], [x + cut, y + h],
        [x, y + h - cut], [x, y + cut]], withAlpha(c, 0.34));
    cv.quad([[x + cut + 1, y + 1], [x + w - cut - 1, y + 1], [x + w - 1, y + cut + 1],
        [x + w - 1, y + h - cut - 1], [x + w - cut - 1, y + h - 1], [x + cut + 1, y + h - 1],
        [x + 1, y + h - cut - 1], [x + 1, y + cut + 1]], withAlpha(c, o.filled == null ? 0.13 : o.filled));
    cv.text(G.nameCase(label), x + w / 2, y + h / 2 + (o.size || 16) * 0.35,
        o.size || 16, o.textColor ? (t[o.textColor] || o.textColor) : c,
        { align: 'center', font: 'bold', spacing: 0.25 });
    return w;
}

function button(cv, t, x, y, w, h, label, run, opts) {
    // Retain the established input targets, confirmation timer, disabled state,
    // busy handling and callbacks from the shared app kit.
    return G.button(cv, t, x, y, w, h, label, run, opts);
}

module.exports = { theme, panel, frame, pill, button };
