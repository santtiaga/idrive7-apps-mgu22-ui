# MGU22 Material Expressive UI

A presentation/interaction layer for the existing MGU22 canvas runtime. It is deliberately
separate from app diagnostics, signal subscriptions, UDS/TASU transport, persistence and
vehicle data.

## Architecture

- **Shape system** — logical-pixel shape, sizing, inset and tonal-surface tokens.
- **State engine** — per-component pressed/focused/selected/disabled/hovered state.
- **Motion engine** — deterministic easing, frame-stepped springs and numeric geometry morphs.
- **Interactive components** — Button, Switch, Checkbox, Radio and Segmented Control.
- **Touch feedback** — ripple/state layer/focus ring, rendered through Recorder targets.

## Runtime constraints

- Draw with the existing Recorder/Canvas API and register hit regions with `cv.target`.
- Advance motion from the existing frame loop; do not introduce timers or another render loop.
- Preserve the existing `G.button`, `G.segment`, Display controller routing and touch coordinate model
  until component parity is proven.
- Respect the software renderer as well as the GPU renderer. Keep static geometry cacheable.
- Components receive values and callbacks; they do not own diagnostic or vehicle state.
- Hover is an optional input state; the in-car touch/controller interaction remains primary.

## Initial modules

`shape.js`, `state.js` and `motion.js` are framework-free foundations. The next layer will add
component drawing and feedback against the exact Recorder API, followed by isolated tests.

## Component API

```js
const { MaterialUI } = require('../../kit/runtime/material');
const material = new MaterialUI();

// At the beginning of each draw frame:
material.beginFrame(Date.now());
material.resetFrame();
material.drawButton(cv, theme, { x: 20, y: 20, w: 220, h: 52 }, {
    key: 'scan', label: 'Scan', variant: 'filled', onClick: startScan,
});
// Equivalent methods: drawSwitch, drawCheckbox, drawRadio, drawSegmentedControl.
// checked/value are controlled by the app; onChange reports the requested next value.
```

For native touch feedback, forward the renderer's touch phases from the app's existing
`ctx.onTouch` hook (coordinates must be in the same logical canvas coordinate space as
the component bounds):

```js
ctx.onTouch((phase, x, y) => material.pointerEvent(phase, x, y));
```

The handler returns true when a component owns the gesture. It then invokes that component's
callback on a matching release. `Recorder.target` remains registered for iDrive controller
activation and non-native input. Call `material.setFocused(key)` when the controller focus
changes. Call `material.destroy()` when the screen is disposed.

The UI controller does not create a timer. Call `beginFrame` from the app's existing frame
callback while a press or ripple is animating; the next recorded frame updates the state layer,
spring press response and ripple. Switch thumb travel, checkbox mark, radio dot and segmented
selection also use frame-stepped springs when their controlled values change. In a static/software-only screen, feedback remains a brief
state change on the next normal redraw.
