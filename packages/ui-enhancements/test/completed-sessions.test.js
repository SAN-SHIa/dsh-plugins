import assert from 'node:assert/strict';
import test from 'node:test';
import {createFeature} from '../src/features/completed-sessions.js';
let Component, entry;
createFeature(() => ({createElement: (_, props, text) => text})).apply({slots: {
  inject: (_, fn) => fn(), register: (meta, fn) => {entry = meta; Component = fn;},
}});
const css = Component();
test('completion styling is disposable, scoped to primary done dots and keeps geometry', () => {
  assert.equal(entry.id, 'local-completed-sessions');
  assert.ok(css.includes('> [data-state="done"]'));
  assert.ok(css.includes('.JoiKIa_searchResultHeading > .JoiKIa_slot'));
  assert.ok(css.includes('width: 9px !important'));
  assert.ok(css.includes('height: 9px !important'));
  assert.ok(!css.includes('data-state="ongoing"'));
  assert.ok(!css.includes('data-state="warning"'));
  assert.ok(!css.includes('padding:'));
});
test('light/dark completion colors are static and forced colors use system palette', () => {
  assert.ok(css.includes('#c65a00')); assert.ok(css.includes('#ffad4d'));
  assert.ok(css.includes('animation: none !important'));
  assert.ok(css.includes('color: Highlight !important'));
  assert.ok(css.includes('outline: 1px solid CanvasText'));
});
