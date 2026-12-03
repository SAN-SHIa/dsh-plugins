import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {sessionRowLayout, folderIconMask} from '../src/features/session-row-layout.js';
import {createFeature} from '../src/features/project-subtitles.js';
const source = readFileSync(new URL('../src/features/project-subtitles.js', import.meta.url), 'utf8');
const css = sessionRowLayout('.test-row');
test('project subtitles only change native date-view sessions', () => {
  assert.ok(source.includes('body[data-dsh-claude-style][data-dsh-claude-date-groups]'));
  assert.ok(source.includes('[data-row-key^="session:"]'));
  assert.ok(source.includes('sessionRowLayout(row)'));
});
test('remote slot is out of flow, with fixed text gutter and right running seat', () => {
  assert.ok(css.includes('padding: 5px 14px 19px 28px !important'));
  assert.ok(css.includes('inset: 5px auto auto 7px !important'));
  assert.ok(css.includes('inset: 5px 14px auto auto !important'));
  assert.ok(css.includes('transform: none !important'));
});
test('project line takes all remaining width with no 40 percent cap or title-width dependency', () => {
  assert.ok(css.includes('inset: 26px 14px auto 28px !important'));
  assert.ok(css.includes('max-width: none !important'));
  assert.ok(css.includes('width: auto !important'));
  assert.ok(!css.includes('anchor-size('));
});
test('pinned wrapper does not add indentation and metadata has consistent metrics', () => {
  assert.ok(css.includes('> .local-pins-text { display: contents; }'));
  assert.ok(css.includes('height: 44px !important'));
  assert.ok(css.includes('font-size: var(--local-sidebar-primary-size, 14px) !important'));
  assert.ok(css.includes('font-size: var(--local-sidebar-secondary-size, 12px) !important'));
});
test('workspace headings reuse the shared folder without replacing native controls', () => {
  let Component;
  createFeature(() => ({createElement: (_, props, css) => css})).apply({slots: {
    inject: (_, fn) => fn(), register: (_, component) => {Component = component;},
  }});
  const css = Component();
  assert.ok(css.includes('[data-row-key^="workspace:"] > .JoiKIa_folder'));
  assert.ok(css.includes('display: inline-flex !important'));
  assert.ok(css.includes('order: -1'));
  assert.ok(css.includes('mask: ' + folderIconMask()));
  assert.ok(!css.includes('JoiKIa_chevron'));
  assert.ok(!css.includes('JoiKIa_projectText'));
});
test('relative activity time sits on the project line without losing hover actions', () => {
  assert.ok(css.includes('.JoiKIa_rowResting { display: contents !important; }'));
  assert.ok(css.includes('inset: 26px 14px auto auto !important'));
  assert.ok(css.includes('font-variant-numeric: tabular-nums'));
  assert.ok(css.includes(':has(.JoiKIa_timestamp)'));
  assert.ok(css.includes('inset-inline-end: 78px !important'));
  assert.ok(css.includes('> :not(.JoiKIa_timestamp) { display: none !important; }'));
});
test('paint expands without moving original title and trailing content coordinates', () => {
  assert.ok(css.includes('width: calc(100% + 8px) !important'));
  assert.ok(css.includes('margin: 0 -6px 0 -2px !important'));
  const leftExtension = 2, rightExtension = 6;
  assert.equal(-leftExtension + 28, 26); // original title inset
  assert.equal(rightExtension - 14, -8); // original trailing inset
  assert.equal(-leftExtension + 7, 5); // original status gutter
});
test('only the passive pin badge is hidden; actionable unpin buttons are not targeted', () => {
  assert.ok(css.includes('> .JoiKIa_rowResting > .JoiKIa_pinIndicator { display: none !important; }'));
  assert.ok(!css.includes('.JoiKIa_pinnedAction { display: none'));
});
