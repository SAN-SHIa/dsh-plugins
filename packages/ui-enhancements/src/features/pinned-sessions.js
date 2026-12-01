import {createPinnedRow} from './pinned-session-row.js';
import {sessionRowLayout, folderIconMask} from './session-row-layout.js';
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
    '.local-pins-heading{display:flex;align-items:center;gap:5px;min-height:28px;line-height:20px;padding:3px var(--dsh-sidebar-row-padding,9px);border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}' +
    '.local-pins-chevron{display:block;flex:none;width:12px;height:12px;transform:rotate(0deg);transition:transform 120ms ease-out}' +
    '.local-pins-heading[aria-expanded=true] .local-pins-chevron{transform:rotate(90deg)}' +
    '@media(prefers-reduced-motion:reduce){.local-pins-chevron{transition:none}}' +
    '.local-pins-heading:focus-visible{outline:2px solid currentColor;outline-offset:-2px}' +
    '.local-pins-list{min-width:0;max-height:32vh;overflow:auto;padding-inline-end:6px;box-sizing:border-box}' +
    '.local-pins-folder{flex:none;width:11px;height:11px;background:currentColor;-webkit-mask:' + FOLDER + ' center / contain no-repeat;mask:' + FOLDER + ' center / contain no-repeat}' +
    '.local-pins-project>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.local-pins-list [aria-selected=true] .local-pins-project{color:var(--dsw-alias-label-secondary)}' +
    sessionRowLayout('body .kB3qhq_root .local-pins-list [data-local-pinned-session]');

  function eligible(row) {
    return row && row.origin !== 'subagent' && (!row.blank || row.retainedBy.mainView > 0);
  }
  // One shared minute clock: relative times only change once a minute, so no
  // pinned row needs to re-render for it more often than that.
  const clock = {
    now: () => Math.floor(Date.now() / 60000) * 60000,
    subscribe(fn) { const id = setInterval(fn, 60000); return () => clearInterval(id); },
  };
  const NONE = [];
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  // A stable selection: keep the previous array when its members are unchanged,
  // so unrelated session updates (streaming turns) never re-render this section.
  const keep = () => {
    let previous = [];
    return next => same(previous, next) ? previous : (previous = next);
  };
  // Memoized lazily: creating the feature must not depend on React internals.
  let MemoRow;
  const rowComponent = () => MemoRow ??= (React.memo ? React.memo(PinnedRow) : PinnedRow);
  function PinList({useSessions, useWorkspaces, useSessionStatus, useHostInfo, usePanelInfo, workspaceText, t,
    open, runAction, requestRename, useSessionAccess, useContextMenu, useContextMenuTarget, renderFactorySlot}) {
    const pins = useWorkspaces(s => s.pinnedSessionIds);
    const archived = useWorkspaces(s => s.archivedSessionIds);
    const ready = useWorkspaces(s => s.phase === 'ready' && s.state !== 'loading');
    const select = React.useMemo(() => {
      const stable = keep();
      const excluded = new Set(archived);
      const wanted = [...new Set(pins)].filter(id => !excluded.has(id));
      return sessions => stable(wanted.filter(id => eligible(sessions.byId[id])));
    }, [pins, archived]);
    const ids = useSessions(select);
    const home = useHostInfo(info => info.home);
    const panelActive = usePanelInfo(info => info.activePanelId !== null);
    const [expanded, setExpanded] = React.useState(true);
    const minute = React.useSyncExternalStore(clock.subscribe, clock.now, clock.now);
    if (!ready || !ids.length) return null;
    return h('section', {className: 'local-pins', 'aria-label': t('heading')},
      h('style', null, css),
      h('button', {type: 'button', className: 'local-pins-heading', 'aria-expanded': expanded,
        onClick: () => setExpanded(v => !v)}, t('heading'), h('svg', {className: 'local-pins-chevron', viewBox: '0 0 16 16',
          'aria-hidden': true, focusable: false, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5,
          strokeLinecap: 'round', strokeLinejoin: 'round'}, h('path', {d: 'm6 4 4 4-4 4'}))),
      expanded && h('div', {className: 'local-pins-list', role: 'tree', 'aria-label': t('heading')}, ids.map(id =>
        h(PinItem, {key: id, id, minute, home, panelActive, workspaceText, useSessions, useWorkspaces, useSessionStatus,
          open, runAction, requestRename, useSessionAccess, useContextMenu, useContextMenuTarget, renderFactorySlot}))));
  }
  // Each row subscribes only to its own session, status and owning project.
  function PinItem({id, minute, home, panelActive, workspaceText, useSessions, useWorkspaces, useSessionStatus, ...rest}) {
    const row = useSessions(s => s.byId[id]);
    const status = useSessionStatus(s => s.get(id));
    const workspace = useWorkspaces(s => s.items.find(item => item.sessionIds.includes(id)));
    // The count needs both tables. Select a primitive from each so an unrelated
    // update re-renders this row only when one of its own sub-agents changes.
    const childIds = useSessions(sessions => (sessions.projectionsBySession[id]?.values.subagentCatalog || NONE).map(child => child.id).join(','));
    const fallbackRunning = useSessions(sessions => childIds === '' ? 0 : childIds.split(',').filter(c => sessions.byId[c]?.running === true).join(','));
    const liveRunning = useSessionStatus(statuses => childIds === '' ? '' : childIds.split(',').filter(c => statuses.get(c)?.running === true).join(','));
    const liveKnown = useSessionStatus(statuses => childIds === '' ? '' : childIds.split(',').filter(c => statuses.get(c)?.running !== undefined).join(','));
    const runningSubagentCount = childIds === '' ? 0 : childIds.split(',').filter(c =>
      liveKnown.split(',').includes(c) ? liveRunning.split(',').includes(c) : String(fallbackRunning).split(',').includes(c)).length;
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
