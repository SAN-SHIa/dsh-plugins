// SessionNodeItem is private to ui-workspace in 0.2.2-rc.5. Mirror its DOM
// contract, but keep operations, menu providers, overlays and icons host-owned.
export function createPinnedRow(require) {
  const React = require('react');
  const {HoverCard, StateDot, Tooltip, IconPinFillRegular, IconArchiveOutlineRegular,
    relativeTime} = require('@deepseek-ai/dsh-client-ui-primitives');
  const h = React.createElement;
  const css = name => 'JoiKIa_' + name;
  const stop = event => event.stopPropagation();

  function statuses(row, status, count, t) {
    const pending = {
      approval: ['status.waitingApproval', 'status.compact.approval'],
      'plan-review': ['status.planReview', 'status.compact.planReview'],
      question: ['status.waitingAnswer', 'status.compact.answer'],
    }[status?.pendingInteraction?.kind];
    const result = [];
    if (Array.isArray(pending)) result.push({state: 'warning', label: t(pending[0]), short: t(pending[1])});
    else if (status?.running ?? row.running) result.push({state: 'ongoing', label: t('status.running')});
    if (count > 0) result.push({state: 'ongoing', label: t(count === 1
      ? 'status.subagentsRunning.one' : 'status.subagentsRunning.other', {n: count})});
    if (!result.length) result.push(status?.completionUnread === true
      ? {state: 'done', label: t('status.completed')} : {state: 'idle', label: t('status.idle')});
    return result;
  }

  function displayPath(path, home) {
    if (!path || !home || /^[A-Za-z]:[/\\]|^\\\\/.test(path) || /^[A-Za-z]:[/\\]|^\\\\/.test(home)) return path;
    const root = home.replace(/\/+$/, '');
    if (!root) return path;
    if (path.replace(/\/+$/, '') === root) return '~';
    return path.startsWith(root + '/') ? '~' + path.slice(root.length) : path;
  }

  function timeLabels(updatedAt, now, t) {
    if (!Number.isFinite(updatedAt)) return {};
    const {unit, n} = relativeTime(updatedAt, now);
    const compact = unit === 'now' ? t('time.now') : t('time.' + unit, {n});
    return {compact, full: unit === 'now' ? compact : t('time.ago', {t: compact})};
  }

  // Preserve the public title-clipping hooks without running an animation loop.
  function scrollTitle(el, reveal) {
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (reveal && max <= 8) return;
    const smooth = reveal && !el.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (el.scrollTo) el.scrollTo({left: reveal ? max : 0, behavior: smooth ? 'smooth' : 'instant'});
    else el.scrollLeft = reveal ? max : 0;
    el.toggleAttribute('data-clipped', reveal && el.scrollLeft + 1 < max);
    el.toggleAttribute('data-scrolled', reveal && el.scrollLeft > 0);
  }

  // Ambient extensions belong to WorkspaceBrowser; footer entries cannot
  // render its sibling slots. Do not manufacture a session binding here.
  function HoverBody({title, workspace, path, time, states}) {
    return h('div', {className: css('hoverContent')},
      h('div', {className: css('hoverTitle')}, title),
      workspace && h('div', {className: css('hoverPath')}, workspace),
      path && h('div', {className: css('hoverPath')}, path),
      time && h('div', {className: css('hoverTime')}, time),
      states.map(s => h('div', {key: s.label, className: css('hoverStatus')},
        h(StateDot, {state: s.state}), h('span', null, s.label))));
  }

  function QuickActions({target, runAction, useSessionAccess, t}) {
    const id = target.value.sessionId;
    const archive = useSessionAccess(id, 'workspace/archiveSession');
    const unpin = useSessionAccess(id, 'workspace/unpinSession');
    const button = (action, label, aria, Icon, pinned) => h(Tooltip, {label: t(label),
      side: 'bottom', align: 'end', delayMs: 500, portal: true},
    h('button', {type: 'button', className: css('iconButton') + (pinned ? ' ' + css('pinnedAction') : ''),
      'aria-label': t(aria), onClick: e => {e.stopPropagation(); runAction(target, action);}}, h(Icon, {size: 14})));
    // Host touch CSS hides non-pin quick actions beneath the slot wrapper.
    return h('span', {'data-slot': 'local-pins.quick-actions', style: {display: 'contents'}},
      archive && button('session.archive/archive', 'actions.archive', 'menu.archiveSession', IconArchiveOutlineRegular, false),
      unpin && button('session.pin/pin', 'actions.unpin', 'menu.unpinSession', IconPinFillRegular, true));
  }

  return function PinnedRow({row, selected, now, status, runningSubagentCount = 0, workspace, home,
    open, requestRename, runAction, renderFactorySlot, useContextMenu,
    useContextMenuTarget, useSessionAccess, t}) {
    const rawTitle = row.title?.trim() || '';
    const title = row.blank ? t('session.new') : rawTitle || t('session.untitled');
    const target = row.blank ? undefined : {kind: 'session', value: {sessionId: row.id, displayTitle: rawTitle}};
    const states = statuses(row, status, runningSubagentCount, t);
    const primary = states[0];
    const {compact, full} = row.blank ? {} : timeLabels(row.updatedAt, now, t);
    const path = row.cwd || workspace?.path;
    const workspaceName = workspace?.title === 'default-workspace' ? t('workspace.defaultName')
      : workspace?.title?.trim() || (workspace?.path || path)?.split(/[/\\]/).filter(Boolean).pop() || path || t('group.ungrouped');
    const menuOpen = useContextMenuTarget(v => v?.kind === 'session' && v.value.sessionId === row.id);
    const renamable = useSessionAccess(row.id, 'session/rename');
    const {getTriggerProps} = useContextMenu();
    const rowRef = React.useRef(null);
    const titleRef = React.useRef(null);
    const cancelRename = React.useRef(null);
    React.useEffect(() => () => {cancelRename.current?.();}, []);
    React.useEffect(() => {
      scrollTitle(titleRef.current, menuOpen || !!rowRef.current?.matches(':hover'));
    }, [menuOpen, title]);
    const armRename = e => {
      if (e.detail !== 1 || !renamable || !requestRename || !target) return;
      const win = e.currentTarget.ownerDocument.defaultView;
      cancelRename.current?.();
      const cancel = () => {win.removeEventListener('blur', cancel); cancelRename.current = null;};
      cancelRename.current = cancel;
      win.addEventListener('blur', cancel, {once: true});
    };
    const onKeyDown = e => {
      if (e.defaultPrevented || e.repeat || e.nativeEvent?.isComposing || e.target !== e.currentTarget ||
        (e.key !== 'Enter' && e.key !== ' ') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      open(row.id);
    };
    const anchor = h('div', {ref: rowRef, 'data-local-pinned-session': row.id, 'data-row-key': 'pinned:' + row.id,
      className: [css('sessionRow'), selected && css('selected'), menuOpen && css('menuOpen')].filter(Boolean).join(' '),
      role: 'treeitem', 'aria-selected': selected, 'aria-current': selected ? 'page' : undefined, tabIndex: 0,
      onClick: e => {
        if (!e.defaultPrevented && !e.target.closest?.('button, a, input, [role="button"], [role="menuitem"]')) open(row.id);
      }, ...getTriggerProps(target, {onKeyDown}),
      onPointerEnter: e => {if (e.pointerType !== 'touch') scrollTitle(titleRef.current, true);},
      onPointerLeave: () => {if (!menuOpen) scrollTitle(titleRef.current, false);},
    },
    h('span', {className: css('slot')}, !row.blank && primary.state !== 'idle' &&
      h(React.Fragment, null, h(StateDot, {state: primary.state}),
        states.map(s => h('span', {key: s.label, className: css('visuallyHidden')}, s.label)))),
    h('span', {className: 'local-pins-text'},
      h('span', {ref: titleRef, className: css('title'), onMouseDown: armRename,
        onScroll: e => {
          const el = e.currentTarget;
          const revealing = el.scrollLeft > 0;
          el.toggleAttribute('data-scrolled', revealing);
          el.toggleAttribute('data-clipped', revealing && el.scrollLeft + 1 < el.scrollWidth - el.clientWidth);
        }, onDoubleClick: !target || !renamable || !requestRename ? undefined : e => {
          e.stopPropagation();
          if (!cancelRename.current) return;
          cancelRename.current();
          requestRename(row.id, rawTitle);
        }}, title),
      workspaceName && h('span', {className: 'local-pins-project', title: path || workspaceName},
        h('span', {className: 'local-pins-folder', 'aria-hidden': true}), h('span', null, workspaceName))),
    target && h('span', {className: css('rowResting')},
      h('span', {className: css('time') + (primary.short ? '' : ' ' + css('timestamp')),
        'aria-hidden': primary.short ? true : undefined}, primary.short ?? compact),
      h('span', {className: css('pinIndicator'), role: 'img', 'aria-label': t('row.pinned'), title: t('row.pinned')},
        h(IconPinFillRegular, {size: 14}))),
    target && h('span', {className: css('rowActions'), onClick: stop},
      renderFactorySlot('contextMenu.button', {target, label: t('actions.session.aria', {name: title}), className: css('iconButton')}),
      h('span', {className: css('rowQuickActions')}, runAction && h(QuickActions, {target, runAction, useSessionAccess, t}))));
    return h(HoverCard, {anchor, content: h(HoverBody, {title, workspace: workspaceName, path: displayPath(path, home), time: full, states}),
      openDelayMs: 800, grouped: true, disabled: menuOpen, copyText: target && (rawTitle || undefined),
      copyLabel: t('copy'), copiedLabel: t('hover.copied')});
  };
}
