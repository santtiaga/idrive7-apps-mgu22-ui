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
