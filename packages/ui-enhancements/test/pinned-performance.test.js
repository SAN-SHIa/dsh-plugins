import assert from 'node:assert/strict';
import test from 'node:test';
import {createPinnedSelectors, countRunningChildren, createWorkspaceLookup, createMinuteClock, pinnedDuplicateCss} from '../src/features/pinned-performance.js';

test('2000 nonvisual updates preserve row and status identities; visible changes invalidate', () => {
  const selectors = createPinnedSelectors(), row = selectors.row('a'), status = selectors.status('a');
  const state = {byId: {a: {id: 'a', title: 'Work', updatedAt: 123, retainedBy: {mainView: 1}}}};
  const initial = row(state), initialStatus = status(new Map([['a', {running: true}]]));
  let changes = 0;
  for(let i = 0; i < 2000; i++) {
    const value = row({byId: {a: {...state.byId.a, revision: i, tokenUsage: i}}});
    if(value !== initial) changes++;
    assert.equal(status(new Map([['a', {running: true, detail: i}], ['other', {running: false}]])), initialStatus);
  }
  assert.equal(changes, 0);
  assert.notEqual(row({byId: {a: {...state.byId.a, title: 'Renamed'}}}), initial);
  assert.notEqual(status(new Map([['a', {running: false}]])), initialStatus);
  assert.equal(row({byId: {}}), undefined);
  assert.equal(status(new Map()), undefined);
});

test('children are stable and live false overrides fallback true, with arbitrary ids', () => {
  const select = createPinnedSelectors().children('p');
  const state = {byId: {'a,b': {running: true}, c: {running: true}},
    projectionsBySession: {p: {values: {subagentCatalog: [{id: 'a,b'}, {id: 'c'}]}}}};
  const children = select(state);
  assert.equal(select({...state, byId: {...state.byId, other: {running: true}}}), children);
  assert.equal(countRunningChildren(children, new Map([['a,b', {running: false}]])), 1);
  assert.equal(countRunningChildren(children, new Map()), 2);
  assert.equal(countRunningChildren(children, new Map([['a,b', {running: false}], ['c', {running: false}]])), 0);
  assert.notEqual(select({...state, byId: {...state.byId, c: {running: false}}}), children);
  assert.deepEqual(select({...state, projectionsBySession: {}}), []);
});

test('child running count uses one map lookup per child', () => {
  let reads = 0;
  const statuses = {get() {reads++; return {running: false};}};
  const children = Array.from({length: 500}, (_, i) => ({id: String(i), running: true}));
  assert.equal(countRunningChildren(children, statuses), 0);
  assert.equal(reads, 500);
});

test('workspace memberships scanned once per revision, not per row or render', () => {
  let scans = 0;
  const workspace = {title: 'Project', sessionIds: {[Symbol.iterator]: function* () {scans++; yield 'a'; yield 'b';}}};
  const state = {items: [workspace]}, lookup = createWorkspaceLookup();
  for(let i = 0; i < 2000; i++) {assert.equal(lookup(state, 'a'), workspace); assert.equal(lookup(state, 'b'), workspace);}
  assert.equal(scans, 1);
  assert.equal(lookup({items: []}, 'a'), undefined);
  assert.equal(lookup({items: [workspace]}, 'a'), workspace);
  assert.equal(scans, 2);
});

test('minute clock shares one timer, sleeps when hidden, refreshes on show and cleans up', () => {
  let time = 61000, seq = 0, calls = 0;
  const timers = new Map(), listeners = new Map();
  const doc = {hidden: false, addEventListener(k, fn) {listeners.set(k, fn);}, removeEventListener(k) {listeners.delete(k);}};
  const clock = createMinuteClock({now: () => time, doc: () => doc,
    schedule(fn, ms) {const id = ++seq; timers.set(id, {fn, ms}); return id;}, cancel(id) {timers.delete(id);}});
  assert.equal(timers.size, 0);
  const off1 = clock.subscribe(() => calls++), off2 = clock.subscribe(() => calls++);
  assert.equal(timers.size, 1);
  assert.equal([...timers.values()][0].ms, 59000);
  const [id, timer] = [...timers][0]; timers.delete(id); time = 120000; timer.fn();
  assert.equal(calls, 2); assert.equal(clock.getSnapshot(), 120000); assert.equal(timers.size, 1);
  doc.hidden = true; listeners.get('visibilitychange')();
  assert.equal(timers.size, 0);
  time = 600000; doc.hidden = false; listeners.get('visibilitychange')();
  assert.equal(clock.getSnapshot(), 600000); assert.equal(calls, 4); assert.equal(timers.size, 1);
  off1(); assert.equal(timers.size, 1); off2(); assert.equal(timers.size, 0); assert.equal(listeners.size, 0);
  clock.idleSubscribe(() => calls++)(); assert.equal(timers.size, 0);
});
test('activity selector preserves identity unless order changes and sorts equal/invalid times stably', () => {
  const pins = ['a','b','c','d','e','a','missing','archived','child','blank'];
  const select = createPinnedSelectors().order(pins, ['archived']);
  const state = {byId: {a:{updatedAt:100}, b:{updatedAt:200}, c:{updatedAt:200}, d:{}, e:{updatedAt:NaN},
    archived:{updatedAt:999}, child:{updatedAt:999, origin:'subagent'}, blank:{updatedAt:999, blank:true}}};
  const initial = select(state);
  assert.deepEqual(initial, ['b','c','a','d','e']);
  assert.equal(select({...state, byId:{...state.byId, unrelated:{updatedAt:1000}}}), initial);
  state.byId.b.updatedAt = 250;
  assert.equal(select(state), initial);
  state.byId.a.updatedAt = 300;
  assert.deepEqual(select(state), ['a','b','c','d','e']);
  delete state.byId.a;
  assert.deepEqual(select(state), ['b','c','d','e']);
  assert.equal(pins.length, 10);
});
test('duplicate CSS is stable across activity reordering and escapes arbitrary ids', () => {
  assert.equal(pinnedDuplicateCss([]), '');
  assert.equal(pinnedDuplicateCss(['b','a','a']), pinnedDuplicateCss(['a','b']));
  const css = pinnedDuplicateCss(['a"}body{display:none}']);
  assert.ok(!css.includes('body{'));
  assert.ok(css.includes('.kB3qhq_root:has(.local-pins) [data-sidebar-list-area]'));
  assert.ok(css.includes(':not([role="tree"])'));
});
