'use strict';

const assert = require('assert');
const { MaterialUI, components } = require('../runtime/material');

function recorder() {
    const calls = [], targets = [];
    const cv = {};
    ['roundRect','strokeRoundRect','circle','arc','line','text','clip','noclip'].forEach((name) => {
        cv[name] = (...args) => { calls.push([name].concat(args)); return cv; };
    });
    cv.target = (...args) => { targets.push(args); return cv; };
    cv.calls = calls; cv.targets = targets;
    return cv;
}

const theme = {
    accent: '#8ab4f8', onAccent: '#10243b', onSurface: '#edf1f7',
    onSurfaceVariant: '#b8c2d1', outline: '#727d8b',
    outlineVariant: '#4b5665', surfaceContainerLow: '#1c222c',
    surfaceContainerHighest: '#343d49',
};
const rect = { x: 10, y: 20, w: 160, h: 48 };
const ui = new MaterialUI();
const cv = recorder();

let clicks = 0;
ui.beginFrame(1000);
ui.drawButton(cv, theme, rect, { key: 'b', label: 'Continue', onClick: () => clicks++ });
assert.strictEqual(cv.targets.length, 1);
ui.pointerEvent(1, 40, 40);
assert.strictEqual(ui.getState('b').pressed, true);
ui.beginFrame(1016);
assert(ui.pressProgress('b') > 0);
ui.pointerEvent(3, 40, 40);
assert.strictEqual(clicks, 1);
assert(ui.getRipple('b'));
ui.setFocused('b');
ui.drawButton(cv, theme, rect, { key: 'b', label: 'Continue', onClick: () => clicks++ });
assert(cv.calls.some((c) => c[0] === 'clip'));
assert(cv.calls.some((c) => c[0] === 'strokeRoundRect'));
cv.targets[0][4]();
assert.strictEqual(clicks, 2);
ui.beginFrame(1500);
assert.strictEqual(ui.getRipple('b'), null);

// Each control is controlled by its caller and reports the requested next value.
let switchValue = null, checkboxValue = null, radioValue = null, segmentValue = null;
const cv2 = recorder();
components.switchControl(cv2, theme, rect, { key: 's', checked: false, onChange: (v) => { switchValue = v; } }, ui);
components.checkbox(cv2, theme, rect, { key: 'c', checked: false, onChange: (v) => { checkboxValue = v; } }, ui);
components.radio(cv2, theme, rect, { key: 'r', value: 'diesel', checked: false, onChange: (v) => { radioValue = v; } }, ui);
components.segmentedControl(cv2, theme, rect, {
    key: 'seg', value: 'one', items: [{ label: 'One', value: 'one' }, { label: 'Two', value: 'two' }],
    onChange: (v) => { segmentValue = v; },
}, ui);
assert.strictEqual(cv2.targets.length, 5);
assert.strictEqual(ui.animate('probe', 1, 0), 0);
ui.beginFrame(1516);
assert(ui.animate('probe', 1, 0) > 0);
cv2.targets[0][4](); assert.strictEqual(switchValue, true);
cv2.targets[1][4](); assert.strictEqual(checkboxValue, true);
cv2.targets[2][4](); assert.strictEqual(radioValue, 'diesel');
cv2.targets[4][4](); assert.strictEqual(segmentValue, 'two');

// Disabled controls have no hit target.
const cv3 = recorder();
components.button(cv3, theme, rect, { key: 'disabled', label: 'Unavailable', disabled: true, onClick: () => { throw new Error('disabled action fired'); } }, ui);
assert.strictEqual(cv3.targets.length, 0);

// Focus state is available to the renderer and all components can draw through the Recorder API.
assert.strictEqual(ui.getState('b').focused, true);
assert(cv.calls.some((c) => c[0] === 'circle'));

// Native touch routing captures only a gesture that starts on a registered component.
const touchUi = new MaterialUI();
const cv4 = recorder();
let touchClicks = 0;
touchUi.beginFrame(2000);
touchUi.drawButton(cv4, theme, rect, { key: 'touch', label: 'Touch', onClick: () => { touchClicks++; } });
assert.strictEqual(touchUi.pointerEvent(1, 20, 30), true);
assert.strictEqual(touchUi.getState('touch').pressed, true);
touchUi.beginFrame(2016);
assert(touchUi.pressProgress('touch') > 0);
assert.strictEqual(touchUi.pointerEvent(2, 30, 30), true);
assert.strictEqual(touchUi.pointerEvent(3, 30, 30), true);
assert.strictEqual(touchClicks, 1);
assert(touchUi.getRipple('touch'));
assert.strictEqual(touchUi.hasActiveEffects(), true);
for (let i = 0; i < 50; i++) touchUi.beginFrame(2032 + i * 16);
assert.strictEqual(touchUi.hasActiveEffects(), false);

// Releasing outside the original target cancels activation.
const cancelUi = new MaterialUI();
const cv5 = recorder();
let cancelledClicks = 0;
cancelUi.beginFrame(3000);
cancelUi.drawButton(cv5, theme, rect, { key: 'cancel', label: 'Cancel', onClick: () => { cancelledClicks++; } });
assert.strictEqual(cancelUi.pointerEvent(1, 20, 30), true);
assert.strictEqual(cancelUi.pointerEvent(3, 400, 400), true);
assert.strictEqual(cancelledClicks, 0);

// Async action failures are routed to the app logger rather than becoming unhandled rejections.
const errors = [];
const asyncUi = new MaterialUI({ onError: (error) => errors.push(error.message) });
const asyncCv = recorder();
asyncUi.beginFrame(4000);
asyncUi.drawButton(asyncCv, theme, rect, {
    key: 'async', label: 'Async', onClick: () => Promise.reject(new Error('expected async failure')),
});
asyncUi.pointerEvent(1, 20, 30);
asyncUi.pointerEvent(3, 20, 30);
setTimeout(() => {
    assert.deepStrictEqual(errors, ['expected async failure']);
    process.stdout.write('material components and feedback: OK\\n');
}, 0);
