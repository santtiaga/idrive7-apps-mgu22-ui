'use strict';

const assert = require('assert');
const M = require('./runtime/material');

const { shape, state, motion } = M;

// Shape tokens and bounds.
assert.strictEqual(shape.radius('large'), 20);
assert.strictEqual(shape.radius('full', { w: 60, h: 32 }), 16);
assert.strictEqual(shape.surface({}, 'surfaceContainer'), shape.FALLBACK_SURFACES.surfaceContainer);
assert.strictEqual(shape.morphRadius('small', 'large', 0.5), 14);

// State priority and disabled invariants.
const store = new state.StateStore();
store.set('primary', { selected: true, hovered: true });
assert.strictEqual(store.state('primary'), 'hovered');
store.set('primary', { pressed: true });
assert.strictEqual(store.state('primary'), 'pressed');
store.set('primary', { disabled: true });
assert.strictEqual(store.state('primary'), 'disabled');
assert.strictEqual(store.canActivate('primary'), false);
assert.deepStrictEqual(store.get('primary'), {
    pressed: false, focused: false, selected: true, disabled: true, hovered: false,
});

// Tween endpoints and geometry morph.
assert.strictEqual(motion.tween(0, 100, 0, 200, 'standard'), 0);
assert.strictEqual(motion.tween(0, 100, 200, 200, 'standard'), 100);
assert.deepStrictEqual(motion.morph({ x: 0, r: 8 }, { x: 20, r: 24 }, 0.5), { x: 10, r: 16 });

// Spring converges without a timer or independent animation loop.
const spring = new motion.Spring(0, { frequency: 18 });
spring.setTarget(1);
for (let i = 0; i < 240; i++) spring.update(1 / 60);
assert.strictEqual(spring.value, 1);
assert.strictEqual(spring.settled, true);

process.stdout.write('material primitives: OK\\n');
