import {readSidebarExpanded, writeSidebarExpanded} from './sidebar-preferences.js';
import {createPinnedRow} from './pinned-session-row.js';
import {sessionRowLayout, folderIconMask} from './session-row-layout.js';
import {createPinnedSelectors, countRunningChildren, createWorkspaceLookup, createMinuteClock, pinnedDuplicateCss} from './pinned-performance.js';
import {sidebarType} from './sidebar-type.js';
export function createFeature(require) {
  const React = require('react');
  const {createPortal} = require('react-dom');
  const h = React.createElement;
  const PinnedRow = createPinnedRow(require);
  // Do not style nested action buttons: they belong to the host and its skin.
  // Same folder glyph as the date-view project line, so both read identically.
  const FOLDER = folderIconMask();
  const css =
    '.local-pins{min-width:0;margin:4px 0 8px;color:var(--dsw-alias-label-primary);font:inherit}' +
    '.local-pins-heading{display:flex;align-items:center;gap:5px;min-height:28px;padding:3px var(--dsh-sidebar-row-padding,9px);border:0;background:transparent;font:inherit;cursor:pointer;' + sidebarType('secondary') + '}' +
    '.local-pins-chevron{display:block;flex:none;width:12px;height:12px;transform:rotate(0deg);transition:transform 120ms ease-out}' +
    '.local-pins-heading[aria-expanded=true] .local-pins-chevron{transform:rotate(90deg)}' +
    '@media(prefers-reduced-motion:reduce){.local-pins-chevron{transition:none}}' +
    '.local-pins-heading:focus-visible{outline:2px solid currentColor;outline-offset:-2px}' +
    // Use the outer sidebar scrollport, not a fractional-height inner scroller
    // that clips the last pinned row immediately above Workspace.
    '.local-pins-list{min-width:0;width:calc(100% + 8px);margin-inline-start:-2px;max-height:none;overflow:visible;padding-inline:2px 12px;box-sizing:border-box}' +
    '.local-pins-folder{flex:none;width:11px;height:11px;background:currentColor;-webkit-mask:' + FOLDER + ' center / contain no-repeat;mask:' + FOLDER + ' center / contain no-repeat}' +
    '.local-pins-project>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    sessionRowLayout('body .kB3qhq_root .local-pins-list [data-local-pinned-session]');

  function eligible(row) {
    return row && row.origin !== 'subagent' && (!row.blank || row.retainedBy.mainView > 0);
  }
  const clock = createMinuteClock();
  const selectors = createPinnedSelectors();
  const workspaceFor = createWorkspaceLookup();
  // Memoized lazily: creating the feature must not depend on React internals.
  let MemoRow;
  const rowComponent = () => MemoRow ??= (React.memo ? React.memo(PinnedRow) : PinnedRow);
  function PinList({useSessions, useWorkspaces, useSessionStatus, useHostInfo, usePanelInfo, workspaceText, t,
    open, runAction, requestRename, useSessionAccess, useContextMenu, useContextMenuTarget, renderFactorySlot}) {
    const pins = useWorkspaces(s => s.pinnedSessionIds);
    const archived = useWorkspaces(s => s.archivedSessionIds);
    const ready = useWorkspaces(s => s.phase === 'ready' && s.state !== 'loading');
    const select = React.useMemo(() => selectors.order(pins, archived), [pins, archived]);
    const ids = useSessions(select);
    const duplicateCss = React.useMemo(() => pinnedDuplicateCss(ids), [ids]);
    const home = useHostInfo(info => info.home);
    const panelActive = usePanelInfo(info => info.activePanelId !== null);
    const [expanded, setExpanded] = React.useState(() => readSidebarExpanded('pinned'));
    const clockNeeded = expanded && ready && ids.length > 0;
    const minute = React.useSyncExternalStore(clockNeeded ? clock.subscribe : clock.idleSubscribe, clock.getSnapshot, clock.getSnapshot);
    if (!ready || !ids.length) return null;
    return h('section', {className: 'local-pins', 'aria-label': t('heading')},
      h('style', null, css + duplicateCss),
      h('button', {type: 'button', className: 'local-pins-heading', 'aria-expanded': expanded,
        onClick: () => {const next = !expanded; writeSidebarExpanded('pinned', next); setExpanded(next);}}, t('heading'), h('svg', {className: 'local-pins-chevron', viewBox: '0 0 16 16',
          'aria-hidden': true, focusable: false, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
          strokeLinecap: 'round', strokeLinejoin: 'round'}, h('path', {d: 'm6 4 4 4-4 4'}))),
      expanded && h('div', {className: 'local-pins-list', role: 'tree', 'aria-label': t('heading')}, ids.map(id =>
        h(PinItem, {key: id, id, minute, home, panelActive, workspaceText, useSessions, useWorkspaces, useSessionStatus,
          open, runAction, requestRename, useSessionAccess, useContextMenu, useContextMenuTarget, renderFactorySlot}))));
  }
  // Each row subscribes only to its own session, status and owning project.
  function PinItem({id, minute, home, panelActive, workspaceText, useSessions, useWorkspaces, useSessionStatus, ...rest}) {
    const selectRow = React.useMemo(() => selectors.row(id), [id]);
    const selectStatus = React.useMemo(() => selectors.status(id), [id]);
    const selectChildren = React.useMemo(() => selectors.children(id), [id]);
    const selectWorkspace = React.useMemo(() => state => workspaceFor(state, id), [id]);
    const row = useSessions(selectRow);
    const status = useSessionStatus(selectStatus);
    const workspace = useWorkspaces(selectWorkspace);
    const children = useSessions(selectChildren);
    const selectCount = React.useMemo(() => state => countRunningChildren(children, state), [children]);
    const runningSubagentCount = useSessionStatus(selectCount);
    if (!row) return null;
    return h(rowComponent(), {...rest, row, now: minute, home, t: workspaceText, selected: !panelActive && row.retainedBy.mainView > 0,
      workspace, status, runningSubagentCount});
  }

  function PinnedSection({wide, ...props}) {
    const anchor = React.useRef(null);
    const [target, setTarget] = React.useState(null);
    React.useLayoutEffect(() => {
      if (!wide) return;
      // This host has one workspace slot and no before-list slot. Its region
      // and footer share a sidebar lifetime. Never move or clone host rows.
      const region = anchor.current?.closest('.kB3qhq_root')?.querySelector('[data-sidebar-scrollport] .kB3qhq_regionArea');
      if (!region) return;
      const mount = region.ownerDocument.createElement('div');
      mount.style.flex = 'none';
      region.prepend(mount);
      setTarget(mount);
      return () => { mount.remove(); setTarget(null); };
    }, [wide]);
    return h(React.Fragment, null, h('span', {ref: anchor, hidden: true}),
      wide && target && createPortal(h(PinList, props), target));
  }
  return {
    inject: ['slots', 'uiWorkspace', 'workspaces', 'sessions', 'locale', 'contextMenus', 'remote'],
    apply(ctx) {
      const hostInfo = {getSnapshot: () => ctx.remote.$host, subscribe: fn => ctx.on('connection/reset', fn)};
      const workspaceText = ctx.locale.bind('workspace');
      // Resolve on activation, not at render time. The host checks current
      // permissions, owns confirmations, and reports action failures itself.
      const runAction = (target, id) => {
        const resolution = ctx.contextMenus.resolve(target);
        try { resolution.select(id); } finally { resolution.dispose(); }
      };
      const requestRename = (sessionId, displayTitle) => runAction({kind: 'session', value: {sessionId, displayTitle}}, 'session.rename/rename');
      ctx.effect(() => ctx.locale.register('localPinnedSessions', {
        en: {heading: 'Pinned'}, zh: {heading: '置顶'},
      }));
      ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
        name: 'sidebar.footer.action', id: 'local-pinned-sessions', locale: 'localPinnedSessions',
        inject: () => ({hooks: {contextMenuTarget: ctx.contextMenus.active, hostInfo}, workspaceText, runAction, requestRename, open(id) {
          const ws = ctx.workspaces.list.getSnapshot();
          if (ws.phase === 'ready' && ws.state !== 'loading' && ws.pinnedSessionIds.includes(id) &&
              !ws.archivedSessionIds.includes(id) && eligible(ctx.sessions.list.getSnapshot().byId[id])) {
            ctx.uiWorkspace.openSession(id);
          }
        }}),
      }, PinnedSection));
    },
  };
}
