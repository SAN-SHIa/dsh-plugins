import assert from 'node:assert/strict';
import test from 'node:test';
import {createPinnedRow} from '../src/features/pinned-session-row.js';

const h = (type, props, ...children) => ({type, props: props ?? {}, children: children.flat(Infinity)});
const react = {createElement: h, Fragment: 'fragment', useEffect() {}, useRef: current => ({current})};
const ui = {IconFolderCloseRegular: 'folder', HoverCard: 'hover-card', StateDot: 'status', Tooltip: 'tip', IconPinFillRegular: 'pin',
  IconArchiveOutlineRegular: 'archive', relativeTime: () => ({unit: 'minute', n: 5})};
const Row = createPinnedRow(id => id === 'react' ? react : ui);
function descendants(node) {
  if (!node || typeof node !== 'object') return [];
  return [node, ...node.children.flatMap(descendants)];
}
function setup(extra = {}) {
  const actions = [], opens = [];
  const card = Row({row: {id: 'pin1', title: 'Pinned job', cwd: '/home/me/desk', updatedAt: 123},
    selected: true, home: '/home/me', workspace: {title: 'Project A'}, now: 456,
    status: {running: true}, useContextMenuTarget: fn => fn(null), useSessionAccess: () => true,
    useContextMenu: () => ({getTriggerProps: (target, handlers) => ({...handlers, menuTarget: target})}),
    open: id => opens.push(id), renderFactorySlot: (name, props) => h(name, props),
    runAction: (target, id) => actions.push([target.value.sessionId, id]),
    t: (key, args) => args?.t ? key + ':' + args.t : key,
    ...extra});
  const anchor = card.props.anchor;
  const nodes = descendants(anchor);
  const quick = nodes.find(n => typeof n.type === 'function');
  const buttons = quick ? descendants(quick.type(quick.props)).filter(n => n.type === 'button') : [];
  return {anchor, card, nodes, buttons, actions, opens};
}
test('pinned row exposes native layout, workspace, selected state, clock and grouped hover details', () => {
  const {anchor, card, nodes} = setup();
  assert.equal(anchor.props.role, 'treeitem'); assert.equal(anchor.props['aria-selected'], true);
  assert.equal(anchor.props['data-row-key'], 'pinned:pin1'); assert.match(anchor.props.className, /JoiKIa_selected/);
  assert.ok(nodes.some(n => n.props.className === 'local-pins-project' && n.children.flat(9).some(c => c && c.children?.includes('Project A'))), 'project is the second line');
  assert.equal(nodes.filter(n => n.type === 'rowResting').length, 0); assert.ok(nodes.some(n => n.children.includes('time.minute')));
  assert.equal(card.type, ui.HoverCard); assert.equal(card.props.openDelayMs, 800); assert.ok(card.props.grouped);
  const hover = card.props.content.type(card.props.content.props);
  for (const value of ['Pinned job', 'Project A', '~/desk', 'time.ago:time.minute', 'status.running'])
    assert.ok(descendants(hover).some(n => n.children.includes(value)), value);
});
test('more, archive and unpin target this session and do not open it', () => {
  const {anchor,nodes,buttons,actions,opens} = setup();
  assert.deepEqual(nodes.find(n => n.type === 'contextMenu.button').props.target, anchor.props.menuTarget);
  assert.equal(buttons.length, 2);
  let stopped = 0;
  for (const btn of buttons) btn.props.onClick({stopPropagation: () => stopped++});
  assert.deepEqual(actions, [['pin1','session.archive/archive'],['pin1','session.pin/pin']]);
  assert.equal(stopped, 2); assert.deepEqual(opens, []);
  assert.equal(setup({useSessionAccess: () => false}).buttons.length, 0);
  const ev = {key: 'Enter', target: {}, currentTarget: {}, preventDefault() {}};
  anchor.props.onKeyDown(ev); assert.deepEqual(opens, []);
  anchor.props.onKeyDown({...ev, currentTarget: ev.target}); assert.deepEqual(opens, ['pin1']);
});
test('pending interaction outranks running, child activity and unread; idle fallback has no status mark', () => {
  const {nodes,card} = setup({status: {pendingInteraction: {kind: 'approval'}, running: true, completionUnread: true}, runningSubagentCount: 2});
  assert.equal(nodes.find(n => n.type === 'status').props.state, 'warning');
  assert.deepEqual(card.props.content.props.states.map(s => s.state), ['warning', 'ongoing']);
  assert.ok(nodes.some(n => n.children.includes('status.compact.approval')));
  assert.equal(setup({status: {}}).nodes.some(n => n.type === 'status'), false);
});
