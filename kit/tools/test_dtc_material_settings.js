'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const source = fs.readFileSync(path.join(root, 'apps/dtc_scanner/main.js'), 'utf8');
const app = JSON.parse(fs.readFileSync(path.join(root, 'apps/dtc_scanner/app.json'), 'utf8'));

// Parse the complete app source on the same Node versions used by the head unit.
new Function(source);

const required = {
    scope: 'choice',
    info: 'bool',
    autoScan: 'bool',
    plausibility: 'bool',
};
const schema = Object.create(null);
(app.settings || []).forEach((item) => { schema[item.key] = item.type; });
Object.keys(required).forEach((key) => assert.strictEqual(schema[key], required[key], key + ' remains in the existing settings schema'));

const start = source.indexOf('        function drawSettings(cv, t) {');
const end = source.indexOf('\n        let drawn = -1;', start);
assert(start >= 0 && end > start, 'Material settings panel renderer exists');
const panel = source.slice(start, end);
Object.keys(required).forEach((key) => {
    assert(panel.indexOf("settings.get('" + key + "')") >= 0, key + ' reads the persisted setting');
    assert(panel.indexOf("save('" + key + "', value)") >= 0, key + ' writes through Settings.set');
});
assert.strictEqual((panel.match(/material\.drawSwitch\(/g) || []).length, 3, 'three existing boolean preferences use Material Switch');
assert.strictEqual((panel.match(/material\.drawSegmentedControl\(/g) || []).length, 1, 'fault scope uses Material segmented control');
assert(panel.indexOf("settings.set(key, value, 'user')") >= 0, 'changes use the existing user settings/history path');
assert(panel.indexOf("key: 'settings:close'") >= 0, 'panel has a Material close action');
assert(!/doScan|doClear|new Diag|diag\.functional/.test(panel), 'settings presentation does not invoke diagnostic operations');
assert(source.indexOf("key: 'open-settings', label: 'Settings'") >= 0, 'Material canvas action opens the in-app panel');
assert(source.indexOf("ctx.hideButton('BTN_SETTINGS')") >= 0, 'generic HMI Settings action is hidden to avoid competing handlers');
assert(source.indexOf('if (settingsOpen && cv.own)') >= 0, 'custom panel is restricted to the native-owned interactive canvas path');

process.stdout.write('DTC Scanner Material settings: OK\n');
