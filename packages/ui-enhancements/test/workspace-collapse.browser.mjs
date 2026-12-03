// Run inside ego-browser nodejs, which supplies taskSpace/Page globals.
import assert from 'node:assert/strict';
import {mountWorkspaceCollapse} from '../src/features/workspace-collapse-control.js';
import {createFeature} from '../src/features/workspace-collapse.js';
const task = await taskSpace('Workspace collapse regression');
console.log({space: task.spaceId});
const page = task.page('p1');
let Component;
createFeature(() => ({createElement: (_, props, ...children) => children, useRef: () => ({current: null}), useLayoutEffect() {}})).apply({
  effect: fn => fn(), locale: {register: () => {}}, slots: {inject: (_, fn) => fn(), register: (_, fn) => {Component = fn;}},
});
const css = Component({wide: false})[1][0];
await page.goto('about:blank');
const results = await page.evaluate(({css, mountSource}) => {
  document.body.innerHTML = '<style>[data-sidebar-workspace-header]{height:36px;width:350px}.dsh-claude-ws-menu-trigger{position:absolute;left:4px;top:4px;padding:6px;border:0;font:12px/15px sans-serif}.dsh-claude-ws-menu-caret{display:inline-block}#search{position:absolute;right:0;top:4px;width:80px}</style><style>'+css+'</style><div class="kB3qhq_root"><section id="pinned">Pinned remains visible</section><div id="workspace"><div data-sidebar-workspace-header><button id="view" class="dsh-claude-ws-menu-trigger"><span>Workspace</span><span class="dsh-claude-ws-menu-caret">v</span></button><input id="search"></div><div data-sidebar-list-area><button id="session">Session</button></div></div></div>';
  const mount = (0, eval)('(' + mountSource + ')');
  const sidebar = document.querySelector('.kB3qhq_root');
  const list = document.querySelector('[data-sidebar-list-area]');
  const row = document.querySelector('#session');
  let expanded = true;
  const options = {label: open => open ? 'Collapse workspace list' : 'Expand workspace list', getExpanded: () => expanded, setExpanded: v => {expanded = v;}};
  const cleanup = mount(sidebar, options);
  const button = document.querySelector('.local-workspace-collapse');
  const trigger = document.querySelector('#view');
  const placedAfterTitle = button.getBoundingClientRect().left >= trigger.getBoundingClientRect().right - 0.5;
  const oldCaretHidden = getComputedStyle(document.querySelector('.dsh-claude-ws-menu-caret')).display === 'none';
  trigger.querySelector('span').textContent = 'Archived workspaces';
  const tracksLabelWidth = Math.abs(button.getBoundingClientRect().left - trigger.getBoundingClientRect().right) < 1;
  button.click();
  const collapsed = {hidden: getComputedStyle(list).display === 'none', expanded: button.getAttribute('aria-expanded'), pinnedVisible: document.querySelector('#pinned').getClientRects().length > 0, sameRow: row.isConnected, controls: button.getAttribute('aria-controls') === list.id};
  // Exercise the host's focus event even if this background test tab is not focused.
  document.querySelector('#search').dispatchEvent(new FocusEvent('focus', {bubbles: false}));
  const searchReveals = getComputedStyle(list).display !== 'none';
  button.click(); document.querySelector('#view').click();
  const viewReveals = getComputedStyle(list).display !== 'none';
  button.click(); cleanup();
  const disposed = !document.querySelector('.local-workspace-collapse') && getComputedStyle(list).display !== 'none' && !list.hasAttribute('id');
  list.id = 'host-list'; const disposeAgain = mount(sidebar, options);
  const remountCollapsed = document.querySelector('.local-workspace-collapse').getAttribute('aria-expanded') === 'false';
  disposeAgain();
  const preservesHostId = list.id === 'host-list';
  mount(null, options)();
  return {placedAfterTitle, oldCaretHidden, tracksLabelWidth, collapsed, searchReveals, viewReveals, disposed, remountCollapsed, preservesHostId};
}, {css, mountSource: mountWorkspaceCollapse.toString()});
assert.deepEqual(results, {placedAfterTitle: true, oldCaretHidden: true, tracksLabelWidth: true, collapsed: {hidden: true, expanded: 'false', pinnedVisible: true, sameRow: true, controls: true}, searchReveals: true, viewReveals: true, disposed: true, remountCollapsed: true, preservesHostId: true});
console.log(results);
// Finish is intentionally a separate invocation after checking this output.
