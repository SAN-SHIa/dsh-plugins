import assert from 'node:assert/strict';
import test from 'node:test';
import {createFeature} from '../src/features/glass.js';
let render;
createFeature(() => ({createElement: (tag, props, text) => text})).apply({slots: {
 inject: (_, fn) => fn(), register: (_, component) => {render = component;},
}});
const css = render();
test('selection uses neutral tint instead of brand fill and has a subtle boundary', () => {
 assert.ok(css.includes('label-primary) 8%, transparent'));
 assert.ok(css.includes('label-primary) 11%, transparent'));
 assert.ok(css.includes('background-image: none !important'));
 assert.ok(css.includes('box-shadow: inset 0 0 0 1px'));
 assert.ok(!css.includes('brand-primary'));
});
test('contrast and transparency accessibility overrides remain host-owned', () => {
 for(const rule of ['prefers-reduced-transparency: no-preference','prefers-contrast: no-preference','forced-colors: none'])assert.ok(css.includes(rule));
 assert.ok(css.includes('html[data-platform="darwin"] body[data-ds-dark-theme]'));
 assert.ok(!css.includes('body[data-ds-dark-theme] html'));
});
