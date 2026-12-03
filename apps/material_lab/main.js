'use strict';

const mgu = require('./kit/mgu');
const { MaterialUI } = require('./kit/material');

const W = 1600, H = 520;
const material = new MaterialUI();
let switchOn = true;
let checkOn = true;
let radioValue = 'comfort';
let segmentValue = 'overview';
let clicks = 0;
let loop = null;

mgu.run({
    async start(ctx) {
        const { ui, log } = ctx;
        const redraw = () => { if (loop && loop.kick) loop.kick(); };

        function palette() {
            const b = ctx.theme() || {};
            const accent = b.accent2 || b.accent || '#8ab4f8';
            return {
                accent,
                onAccent: b.bg || '#101319',
                onSurface: b.text || '#edf1f7',
                onSurfaceVariant: b.dim || '#b7c1ce',
                outline: b.panelEdge || '#596575',
                outlineVariant: b.panelEdge || '#3b4654',
                surface: b.panelBottom || '#171d26',
                surfaceContainerLow: b.panelTop || '#1c222c',
                surfaceContainer: b.panelTop || '#222a35',
                surfaceContainerHigh: b.panelTop || '#293341',
                surfaceContainerHighest: b.panelEdge || '#343d49',
            };
        }

        function draw() {
            material.beginFrame(Date.now());
            material.resetFrame();
            const t = palette();
            const cv = ctx.canvas(W, H).clear('#101319');

            cv.text('Material components', 42, 48, 28, t.onSurface, { font: 'bold' });
            cv.text('Native Recorder primitives · MGU22 · touch + iDrive controller', 42, 78, 17, t.onSurfaceVariant);

            // Four button variants share the same state, hit-testing and feedback engine.
            material.drawButton(cv, t, { x: 42, y: 112, w: 190, h: 58 }, {
                key: 'filled', label: 'Filled', variant: 'filled', radius: 'full',
                onClick: () => { clicks++; log.info('button filled clicked'); redraw(); },
            });
            material.drawButton(cv, t, { x: 250, y: 112, w: 190, h: 58 }, {
                key: 'tonal', label: 'Tonal', variant: 'tonal', radius: 'full',
                onClick: () => { clicks++; redraw(); },
            });
            material.drawButton(cv, t, { x: 458, y: 112, w: 190, h: 58 }, {
                key: 'outlined', label: 'Outlined', variant: 'outlined', radius: 'full',
                onClick: () => { clicks++; redraw(); },
            });
            material.drawButton(cv, t, { x: 666, y: 112, w: 190, h: 58 }, {
                key: 'text', label: 'Text action', variant: 'text', radius: 'full',
                onClick: () => { clicks++; redraw(); },
            });
            material.drawButton(cv, t, { x: 874, y: 112, w: 190, h: 58 }, {
                key: 'disabled', label: 'Disabled', variant: 'filled', radius: 'full', disabled: true,
            });

            cv.text('Switch', 70, 226, 19, t.onSurface, { font: 'bold' });
            material.drawSwitch(cv, t, { x: 42, y: 240, w: 190, h: 70 }, {
                key: 'switch', checked: switchOn, onChange: (v) => { switchOn = v; log.info('switch ' + v); redraw(); },
            });

            cv.text('Checkbox', 278, 226, 19, t.onSurface, { font: 'bold' });
            material.drawCheckbox(cv, t, { x: 250, y: 240, w: 190, h: 70 }, {
                key: 'checkbox', checked: checkOn, onChange: (v) => { checkOn = v; log.info('checkbox ' + v); redraw(); },
            });

            cv.text('Radio group', 486, 226, 19, t.onSurface, { font: 'bold' });
            material.drawRadio(cv, t, { x: 458, y: 240, w: 82, h: 70 }, {
                key: 'radio-comfort', value: 'comfort', checked: radioValue === 'comfort',
                onChange: (v) => { radioValue = v; log.info('radio ' + v); redraw(); },
            });
            cv.text('Comfort', 540, 280, 17, t.onSurfaceVariant);
            material.drawRadio(cv, t, { x: 630, y: 240, w: 82, h: 70 }, {
                key: 'radio-sport', value: 'sport', checked: radioValue === 'sport',
                onChange: (v) => { radioValue = v; log.info('radio ' + v); redraw(); },
            });
            cv.text('Sport', 712, 280, 17, t.onSurfaceVariant);

            cv.text('Segmented control', 900, 226, 19, t.onSurface, { font: 'bold' });
            material.drawSegmentedControl(cv, t, { x: 874, y: 240, w: 620, h: 70 }, {
                key: 'segments', value: segmentValue,
                items: [
                    { label: 'Overview', value: 'overview' },
                    { label: 'Live data', value: 'live' },
                    { label: 'History', value: 'history' },
                ],
                onChange: (v) => { segmentValue = v; log.info('segment ' + v); redraw(); },
            });

            // State readout makes controlled-value changes observable without touching app logic.
            cv.roundRect(42, 356, 1452, 112, 18, t.surfaceContainerLow);
            cv.strokeRoundRect(42, 356, 1452, 112, 18, 1, t.outlineVariant);
            cv.text('Live state', 68, 390, 18, t.onSurfaceVariant, { font: 'bold' });
            cv.text('Switch: ' + (switchOn ? 'ON' : 'OFF') + '    Checkbox: ' + (checkOn ? 'CHECKED' : 'EMPTY') +
                '    Radio: ' + radioValue.toUpperCase() + '    Segment: ' + segmentValue.toUpperCase(),
                68, 426, 20, t.onSurface, { font: 'bold' });
            cv.text('Button activations: ' + clicks, 1460, 426, 18, t.accent, { align: 'right', font: 'bold' });
            cv.text('Try tapping controls or using the iDrive controller. Disabled has no target.', 68, 453, 15, t.onSurfaceVariant);

            return ui.image('MAIN_GFX', cv);
        }

        ctx.onTouch((phase, x, y) => {
            const handled = material.pointerEvent(phase, x, y);
            if (phase === 1 || phase === 3) log.info('touch ' + phase + ' ' + x.toFixed(1) + ',' + y.toFixed(1) + ' handled=' + handled);
            if (handled) redraw();
            return handled;
        });
        ctx.onLayout(redraw);
        loop = ctx.loop('MAIN', 2, draw);
        draw().then(() => log.info('Material UI Lab ready')).catch((e) => log.warn('Material UI Lab: ' + e));
    },
});
