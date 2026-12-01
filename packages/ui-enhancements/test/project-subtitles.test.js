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
  assert.ok(css.includes('padding: 5px 8px 19px 26px !important'));
  assert.ok(css.includes('inset: 5px auto auto 5px !important'));
  assert.ok(css.includes('inset: 5px 8px auto auto !important'));
  assert.ok(css.includes('transform: none !important'));
});
test('project line takes all remaining width with no 40 percent cap or title-width dependency', () => {
  assert.ok(css.includes('inset: 26px 8px auto 26px !important'));
  assert.ok(css.includes('max-width: none !important'));
  assert.ok(css.includes('width: auto !important'));
  assert.ok(!css.includes('anchor-size('));
});
test('pinned wrapper does not add indentation and metadata has consistent metrics', () => {
  assert.ok(css.includes('> .local-pins-text { display: contents; }'));
  assert.ok(css.includes('height: 44px !important'));
  assert.ok(css.includes('font-size: 13px !important'));
  assert.ok(css.includes('font-size: 11px !important'));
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
