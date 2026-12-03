'use strict';

/** Material Expressive primitives. Components and touch feedback are layered on these modules. */
module.exports = {
    shape: require('./shape'),
    state: require('./state'),
    motion: require('./motion'),
    feedback: require('./feedback'),
    components: require('./components'),
    ui: require('./ui'),
    MaterialUI: require('./ui').MaterialUI,
};
