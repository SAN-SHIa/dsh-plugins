import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createFeature} from '../src/features/pinned-sessions.js';

// Exercise the host slot and its projected rows without modifying any real pins.
function setup() {
  const row = (id, extra) => ({id, title: id, retainedBy: {}, ...extra});
  const statuses = new Map([['two', {running: true}]]);
  const sessions = {projectionsBySession: {one: {values: {subagentCatalog: [{id: 'two'}]}}}, byId: {one: row('one'), two: row('two', {retainedBy: {mainView: 1}}),
    archived: row('archived'), child: row('child', {origin: 'subagent'}), draft: row('draft', {blank: true})}};
  const ws = {phase: 'ready', state: 'ready', pinnedSessionIds: ['two', 'archived', 'one', 'two', 'missing', 'child', 'draft'],
    archivedSessionIds: ['archived'], items: [{title: 'Project A', sessionIds: ['one']}, {title: 'Project B', sessionIds: ['two']}]};
  const opened = [];
  let component, props, target = null, expanded = true, cleanup, clockSubscription;
  const region = {ownerDocument: {createElement: () => ({style: {}, remove() {region.removed = this;}})}, prepend(node) {this.first = node;}};
  const React = {createElement: (type, props, ...children) => ({type, props, children}), useMemo: fn => fn(),
    useRef: () => ({current: {closest: () => ({querySelector: () => region})}}), useLayoutEffect: fn => {cleanup ??= fn();},
    memo: x => x, useSyncExternalStore: (subscribe, get) => {clockSubscription = subscribe; return get();},
    useState: initial => typeof initial === 'function' ? [expanded, value => {expanded = value;}] : [target, v => {target = v;}], Fragment: 'fragment'};
  createFeature(name => name === 'react' ? React : {createPortal: node => node}).apply({
    slots: {inject: (_, fn) => fn(), register: (opts, fn) => {component = fn; props = opts.inject();}}, locale: {register: () => {}, bind: () => key => key}, contextMenus: {active: {}},
    sessions: {list: {getSnapshot: () => sessions}}, workspaces: {list: {getSnapshot: () => ws}},
    uiWorkspace: {openSession: id => opened.push(id)}, effect: fn => fn(),
  });
  const slot = wide => component({...props, wide, useWorkspaces: fn => fn(ws), useSessions: fn => fn(sessions), useSessionAccess: () => true, useContextMenuTarget: () => false, renderFactorySlot: () => null,
    useHostInfo: fn => fn({home: '/home/me'}), useSessionStatus: fn => fn(statuses), usePanelInfo: fn => fn({activePanelId: null}), useContextMenu: () => ({getTriggerProps: target => ({target})}), t: key => key});
  const render = () => {slot(true); const portal = slot(true).children[1]; return portal.type(portal.props);};
  return {render, slot, ws, sessions, region, opened, clockSubscription: () => clockSubscription, dispose: () => cleanup()};
}
// Each entry is a PinItem element; render it to reach the row it produces.
const links = section => section.children[2].children[0].map(item => item.type(item.props));

test('projects host pins across workspaces, independent of visible project rows', () => {
  const s = setup(); const [two, one] = links(s.render());
  assert.deepEqual(links(s.render()).map(n => n.props.row.id), ['two','one']);
  assert.equal(two.props.selected, true); assert.equal(one.props.selected, false);
  assert.deepEqual([two.props.workspace.title, one.props.workspace.title], ['Project B', 'Project A']);
  assert.equal(two.props.status.running, true); assert.equal(one.props.runningSubagentCount, 1);
  assert.equal(two.props.home, '/home/me'); assert.ok(Number.isFinite(two.props.now));
  two.props.open('two'); assert.deepEqual(s.opened, ['two']);
  s.sessions.byId.one.title = 'renamed'; assert.equal(links(s.render())[1].props.row.title, 'renamed');
});
test('unpin, archive and reconnect cannot open a stale shortcut; empty group disappears', () => {
  const s = setup(); const [two, one] = links(s.render());
  s.ws.pinnedSessionIds = ['one']; two.props.open('two'); assert.equal(links(s.render()).length, 1);
  s.ws.state = 'loading'; one.props.open('one'); assert.equal(s.render(), null);
  s.ws.state = 'ready'; s.ws.archivedSessionIds = ['one']; one.props.open('one'); assert.equal(s.render(), null);
  assert.deepEqual(s.opened, []);
});
test('heading toggles rows; narrow sidebar omits the portal and disposal removes only the mount', () => {
  const s = setup(); assert.equal(s.slot(false).children[1], false);
  const chevron = s.render().children[1].children[1];
  assert.equal(chevron.type, 'svg');
  assert.equal(chevron.props['aria-hidden'], true);
  assert.equal(chevron.props.viewBox, '0 0 16 16');
  s.render().children[1].props.onClick(); assert.equal(s.render().children[1].props['aria-expanded'], false);
  assert.equal(s.render().children[2], false); s.render().children[1].props.onClick(); assert.equal(links(s.render()).length, 2);
  s.dispose(); assert.equal(s.region.removed, s.region.first);
});
test('pinned projection consumes shared geometry rather than independent offsets', () => {
  const source = readFileSync(new URL('../src/features/pinned-sessions.js', import.meta.url), 'utf8');
  assert.match(source, /sessionRowLayout\(/);
  assert.doesNotMatch(source, /align-self:|height:44px| - 2px/);
});

test('collapsed, empty and reconnecting sections choose the timer-free subscription', () => {
  const s = setup();
  s.render(); const active = s.clockSubscription();
  s.render().children[1].props.onClick(); s.render(); const idle = s.clockSubscription();
  assert.notEqual(idle, active);
  s.render().children[1].props.onClick(); s.render(); assert.equal(s.clockSubscription(), active);
  s.ws.state = 'loading'; s.render(); assert.equal(s.clockSubscription(), idle);
  s.ws.state = 'ready'; s.ws.pinnedSessionIds = []; s.render(); assert.equal(s.clockSubscription(), idle);
});
test('pinned section follows latest activity and reorders without changing host pins', () => {
  const s = setup(); const original = [...s.ws.pinnedSessionIds];
  s.sessions.byId.one.updatedAt = 200; s.sessions.byId.two.updatedAt = 100;
  assert.deepEqual(links(s.render()).map(n => n.props.row.id), ['one', 'two']);
  s.sessions.byId.two.updatedAt = 300;
  assert.deepEqual(links(s.render()).map(n => n.props.row.id), ['two', 'one']);
  assert.deepEqual(s.ws.pinnedSessionIds, original);
});
test('deduplication CSS stays while folded, changes on unpin and vanishes on reconnect', () => {
  const s = setup();
  const initial = s.render().children[0].children[0];
  assert.ok(initial.includes('[data-sidebar-list-area]'));
  s.render().children[1].props.onClick();
  assert.equal(s.render().children[0].children[0], initial);
  s.ws.pinnedSessionIds = ['one'];
  assert.notEqual(s.render().children[0].children[0], initial);
  s.ws.state = 'loading'; assert.equal(s.render(), null);
});
test('pinned rows grow naturally above Workspace rather than clipping to viewport height', () => {
  const css = setup().render().children[0].children[0];
  const listRule = css.slice(css.indexOf('.local-pins-list{')).split('}')[0];
  assert.ok(listRule.includes('max-height:none'));
  assert.ok(listRule.includes('overflow:visible'));
  assert.ok(!listRule.includes('32vh'));
  assert.ok(!listRule.includes('overflow-y:auto'));
});
