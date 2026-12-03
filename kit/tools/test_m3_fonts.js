'use strict';
/* Runtime-level coverage for the DTC Scanner's opt-in Roboto Flex font map. */
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const fonts = require('../runtime/fonts');
const { Recorder, atlasList } = require('../runtime/record');

const samples = [
    { key: 'label', family: 'm3_label', size: 32, text: 'Fault Scanner — Ошибка: Ёжик' },
    { key: 'bold', family: 'm3_bold', size: 44, text: 'Check Control / Контроль' },
    { key: 'num', family: 'm3_num', size: 64, text: '12345 rpm 42 km/h Ёё' },
];
const map = { label: 'm3_label', bold: 'm3_bold', light: 'm3_label', num: 'm3_num' };
const rec = new Recorder(1200, 180);
rec.fontMap = map;

samples.forEach((s, i) => {
    assert(fonts.has(s.family), 'missing atlas family ' + s.family);
    const atlas = fonts.get(s.family, s.size, s.text);
    assert(atlas, 'cannot load ' + s.family);
    assert(atlas.family === s.family, 'Cyrillic fallback changed family for ' + s.family + ': ' + atlas.family);
    for (const ch of s.text) {
        const cp = ch.codePointAt(0);
        assert(atlas.glyphs[cp], s.family + ' missing U+' + cp.toString(16));
    }
    const measured = rec.textWidth(s.text, s.size, { font: s.key });
    const drawn = rec.text(s.text, 20, 50 + i * 36, s.size, '#ffffff', { font: s.key });
    assert(measured > 0 && Math.abs(measured - drawn) < 0.01, s.family + ' measure/draw mismatch');
});
const usedFamilies = atlasList.filter(a => rec.atlases.has(a.id)).map(a => a.f.family);
samples.forEach(s => assert(usedFamilies.indexOf(s.family) >= 0, 'font map did not use ' + s.family + ': ' + usedFamilies.join(', ')));
console.log('Roboto Flex runtime: 3 atlas families, Latin/Cyrillic glyphs, measurement and draw OK');
