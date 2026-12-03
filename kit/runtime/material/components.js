'use strict';

const { radius, surface, clamp } = require('./shape');
const feedback = require('./feedback');

function colour(theme, key, fallback) {
    const t = theme || {};
    const aliases = {
        onSurface: 'text', onSurfaceVariant: 'dim', onAccent: 'bg',
        outline: 'panelEdge', outlineVariant: 'panelEdge',
    };
    return t[key] || (aliases[key] && t[aliases[key]]) || fallback;
}
function text(cv, label, x, y, h, color, opts) {
    if (label == null || label === '') return;
    const size = (opts && opts.textSize) || Math.min(22, h * 0.42);
    cv.text(String(label), x, y + h / 2 + size * 0.34, size, color, { align: 'center', font: (opts && opts.font) || 'label' });
}
function frame(cv, rect, fill, edge, r, width) {
    cv.roundRect(rect.x, rect.y, rect.w, rect.h, r, fill);
    if (edge) cv.strokeRoundRect(rect.x, rect.y, rect.w, rect.h, r, width || 1, edge);
}
function stateOf(ui, key, props) {
    const s = ui ? ui.getState(key) : {};
    return Object.assign({ pressed: false, focused: false, hovered: false, selected: false, disabled: false }, s, {
        selected: props && props.selected !== undefined ? !!props.selected : !!s.selected,
        disabled: !!(props && props.disabled),
    });
}
function register(cv, ui, key, rect, props, activate) {
    if (props && props.disabled) return;
    if (ui) ui.register(key, rect, activate);
    if (cv.target) cv.target(rect.x, rect.y, rect.w, rect.h, activate, key, rect.r || 0);
}
function overlay(cv, rect, state, ui, key, theme, now) {
    const accent = colour(theme, 'accent', '#8ab4f8');
    const on = colour(theme, 'onSurface', '#edf1f7');
    const press = ui ? ui.pressProgress(key) : (state.pressed ? 1 : 0);
    if (press > 0.01) feedback.drawStateLayer(cv, rect, 'pressed', on, 0.16 * press);
    else if (state.hovered) feedback.drawStateLayer(cv, rect, 'hovered', on);
    if (state.focused) feedback.drawFocusRing(cv, rect, accent, 2);
    if (ui) {
        const ripple = ui.getRipple(key);
        if (ripple) feedback.drawRipple(cv, rect, ripple, now == null ? ui.now : now, on);
    }
}

function button(cv, theme, rect, props, ui) {
    const p = props || {}, key = p.key || 'button', s = stateOf(ui, key, p);
    const r = radius(p.radius || 'large', rect), variant = p.variant || 'filled';
    const accent = colour(theme, 'accent', '#8ab4f8'), onAccent = colour(theme, 'onAccent', '#10243b');
    const fg = colour(theme, 'onSurface', '#edf1f7'), muted = colour(theme, 'onSurfaceVariant', '#b8c2d1');
    const disabled = s.disabled, fill = variant === 'filled' ? accent :
        variant === 'tonal' ? surface(theme, 'surfaceContainerHighest') :
        variant === 'outlined' ? '#00000000' : '#00000000';
    const ink = disabled ? '#8b929c' : variant === 'filled' ? onAccent : variant === 'tonal' ? fg : variant === 'outlined' ? fg : accent;
    const edge = variant === 'outlined' ? colour(theme, 'outline', '#727d8b') : null;
    const press = ui ? ui.pressProgress(key) : (s.pressed ? 1 : 0);
    const scale = feedback.pressScale(press);
    const visual = { x: rect.x + (rect.w * (1 - scale)) / 2, y: rect.y + (rect.h * (1 - scale)) / 2,
        w: rect.w * scale, h: rect.h * scale };
    frame(cv, visual, disabled ? surface(theme, 'surfaceContainerLow') : fill, edge, r * scale, 1);
    overlay(cv, Object.assign({}, rect, { r }), s, ui, key, theme, ui && ui.now);
    text(cv, p.label || '', rect.x + rect.w / 2, rect.y, rect.h, disabled ? muted : ink, p);
    if (p.onClick) register(cv, ui, key, Object.assign({}, rect, { r }), p, () => {
        if (ui) ui.activate(key, rect, p.onClick);
        else p.onClick();
    });
}

function switchControl(cv, theme, rect, props, ui) {
    const p = props || {}, key = p.key || 'switch', s = stateOf(ui, key, p), checked = !!p.checked;
    const trackW = Math.min(rect.w, rect.h * 1.8), trackH = Math.min(rect.h * 0.62, 32);
    const x = rect.x + (rect.w - trackW) / 2, y = rect.y + (rect.h - trackH) / 2, r = trackH / 2;
    const accent = colour(theme, 'accent', '#8ab4f8'), outline = colour(theme, 'outline', '#727d8b');
    const track = s.disabled ? surface(theme, 'surfaceContainerHigh') : checked ? accent : surface(theme, 'surfaceContainerHighest');
    cv.roundRect(x, y, trackW, trackH, r, track);
    cv.strokeRoundRect(x, y, trackW, trackH, r, 1, checked ? track : outline);
    const d = Math.min(rect.h * 0.72, trackH + 10), travel = trackW - d;
    const position = ui ? ui.animate(key + ':thumb', checked ? 1 : 0, checked ? 1 : 0) : (checked ? 1 : 0);
    const cx = x + d / 2 + travel * position, cy = rect.y + rect.h / 2;
    cv.circle(cx, cy, d / 2, s.disabled ? '#a0a7b0' : checked ? colour(theme, 'onAccent', '#10243b') : mutedColour(theme));
    if (!checked && !s.disabled) cv.circle(cx, cy, Math.max(2, d * 0.12), outline);
    overlay(cv, rect, s, ui, key, theme, ui && ui.now);
    if (p.onChange) register(cv, ui, key, rect, p, () => {
        if (ui) ui.activate(key, rect, () => p.onChange(!checked));
        else p.onChange(!checked);
    });
}

function mutedColour(theme) { return colour(theme, 'onSurfaceVariant', '#b8c2d1'); }

function checkbox(cv, theme, rect, props, ui) {
    const p = props || {}, key = p.key || 'checkbox', s = stateOf(ui, key, p), checked = !!p.checked;
    const size = Math.min(rect.h * 0.62, rect.w, 30), x = rect.x + (rect.w - size) / 2, y = rect.y + (rect.h - size) / 2;
    const r = Math.min(5, size * 0.2), accent = colour(theme, 'accent', '#8ab4f8');
    frame(cv, { x, y, w: size, h: size }, checked ? accent : '#00000000',
        s.disabled ? '#737b86' : checked ? accent : colour(theme, 'outline', '#8793a2'), r, 2);
    const mark = ui ? ui.animate(key + ':check', checked ? 1 : 0, checked ? 1 : 0) : (checked ? 1 : 0);
    if (mark > 0.02) {
        const c = colour(theme, 'onAccent', '#10243b'), lw = Math.max(2, size * 0.1);
        cv.line(x + size * 0.22, y + size * 0.52, x + size * (0.22 + 0.21 * mark), y + size * (0.52 + 0.20 * mark), lw * mark, c);
        cv.line(x + size * (0.43), y + size * (0.72), x + size * (0.43 + 0.37 * mark), y + size * (0.72 - 0.42 * mark), lw * mark, c);
    }
    overlay(cv, rect, s, ui, key, theme, ui && ui.now);
    if (p.onChange) register(cv, ui, key, rect, p, () => {
        if (ui) ui.activate(key, rect, () => p.onChange(!checked));
        else p.onChange(!checked);
    });
}

function radio(cv, theme, rect, props, ui) {
    const p = props || {}, key = p.key || 'radio', s = stateOf(ui, key, p), checked = !!p.checked;
    const d = Math.min(rect.h * 0.62, rect.w, 30), cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
    const accent = colour(theme, 'accent', '#8ab4f8');
    cv.circle(cx, cy, d / 2, checked ? accent : '#00000000');
    cv.arc(cx, cy, d / 2 - 1, d / 2 + 1, 0, 360, s.disabled ? '#737b86' : checked ? accent : colour(theme, 'outline', '#8793a2'));
    const dot = ui ? ui.animate(key + ':dot', checked ? 1 : 0, checked ? 1 : 0) : (checked ? 1 : 0);
    if (dot > 0.02) cv.circle(cx, cy, d * 0.18 * dot, colour(theme, 'onAccent', '#10243b'));
    overlay(cv, rect, s, ui, key, theme, ui && ui.now);
    if (p.onChange) register(cv, ui, key, rect, p, () => {
        if (ui) ui.activate(key, rect, () => p.onChange(p.value));
        else p.onChange(p.value);
    });
}

function segmentedControl(cv, theme, rect, props, ui) {
    const p = props || {}, items = p.items || [], key = p.key || 'segmented', count = Math.max(1, items.length);
    const r = radius(p.radius || 'large', rect), fill = surface(theme, 'surfaceContainerLow');
    frame(cv, rect, fill, colour(theme, 'outlineVariant', '#4b5665'), r, 1);
    const inset = 4, gap = 2, cellW = (rect.w - inset * 2 - gap * (count - 1)) / count;
    items.forEach((item, i) => {
        const itemKey = key + ':' + i, selected = item.value === p.value;
        const cell = { x: rect.x + inset + i * (cellW + gap), y: rect.y + inset, w: cellW, h: rect.h - inset * 2 };
        const s = stateOf(ui, itemKey, { disabled: item.disabled, selected });
        const cr = radius('medium', cell);
        const selection = ui ? ui.animate(key + ':selection:' + i, selected ? 1 : 0, selected ? 1 : 0) : (selected ? 1 : 0);
        if (selection > 0.02) {
            const c = surface(theme, 'surfaceContainerHighest');
            cv.roundRect(cell.x, cell.y, cell.w, cell.h, cr, c + Math.round(selection * 255).toString(16).padStart(2, '0'));
        }
        overlay(cv, Object.assign({}, cell, { r: cr }), s, ui, itemKey, theme, ui && ui.now);
        text(cv, item.label, cell.x + cell.w / 2, cell.y, cell.h,
            item.disabled ? '#858d98' : selected ? colour(theme, 'onSurface', '#edf1f7') : mutedColour(theme), p);
        if (!item.disabled && p.onChange) register(cv, ui, itemKey, cell, item, () => {
            if (ui) ui.activate(itemKey, cell, () => p.onChange(item.value));
            else p.onChange(item.value);
        });
    });
}

module.exports = { button, switchControl, checkbox, radio, segmentedControl };
