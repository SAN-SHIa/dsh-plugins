export function createFeature(require) {
  const React = require('react');
  // Pure projection: never writes registry order or moves React-owned DOM nodes.
  function projectItems(items, summaries, view, archivedIds) {
    if (view.orderBy !== 'updated' || view.groupBy === 'flat') return items;
    const archived = new Set(archivedIds);
    const rank = new Map(items.map(workspace => {
      let latest = -Infinity;
      for (const id of workspace.sessionIds) {
        const session = summaries[id];
        if (!session || session.blank || session.origin === 'subagent') continue;
        if (view.archivedFilter === 'only' ? !archived.has(id) : view.archivedFilter !== 'show' && archived.has(id)) continue;
        if (Number.isFinite(session.updatedAt)) latest = Math.max(latest, session.updatedAt);
      }
      return [workspace.workspaceId, latest];
    }));
    if (view.groupBy === 'workspace-tree') {
      const paths = new Map(items.map(w => [w.path.replaceAll('\\', '/').replace(/\/+$/, ''), w.workspaceId]));
      for (const workspace of items) {
        let path = workspace.path.replaceAll('\\', '/').replace(/\/+$/, '');
        const latest = rank.get(workspace.workspaceId);
        while (path.includes('/')) {
          path = path.slice(0, path.lastIndexOf('/'));
          const parent = paths.get(path);
          if (parent !== undefined) rank.set(parent, Math.max(rank.get(parent), latest));
        }
      }
    }
    const sorted = items.map((item, index) => ({item, index})).sort((a, b) => {
      const ar = rank.get(a.item.workspaceId), br = rank.get(b.item.workspaceId);
      return ar === br ? a.index - b.index : ar > br ? -1 : 1;
    }).map(row => row.item);
    return sorted.every((item, index) => item === items[index]) ? items : sorted;
  }
  return {
    inject: ['slots', 'uiWorkspace'],
    apply(ctx) {
      ctx.slots.inject('sidebar.workspaces', () => {
        const original = ctx.slots.entriesOfSlot('sidebar.workspaces')[0];
        if (!original || typeof original.component !== 'function' || !original.store) return;
        function SortedWorkspaceBrowser(props) {
          const orderBy = props.useStore(s => s.orderBy);
          const groupBy = props.useStore(s => s.groupBy);
          const archivedFilter = props.useStore(s => s.archivedFilter ?? 'default');
          const items = props.useWorkspaces(s => s.items);
          const archivedIds = props.useWorkspaces(s => s.archivedSessionIds);
          const selectOrder = React.useMemo(() => {
            let previous = items;
            return state => {
              const next = projectItems(items, state.byId, {orderBy, groupBy, archivedFilter}, archivedIds);
              if (next.length !== previous.length || next.some((item, index) => item !== previous[index])) previous = next;
              return previous;
            };
          }, [items, orderBy, groupBy, archivedFilter, archivedIds]);
          const sorted = props.useSessions(selectOrder);
          const useSortedWorkspaces = React.useMemo(() => (select, equal) =>
            props.useWorkspaces(state => select(state.items === items && sorted !== items ? {...state, items: sorted} : state), equal),
          [props.useWorkspaces, items, sorted]);
          return React.createElement(Browser, {...props, useWorkspaces: useSortedWorkspaces});
        }
        // Adapt the existing entry so its child-slot authorization and store survive.
        // This inspected-host adapter is reversible and intentionally version-sensitive.
        const Browser = original.component;
        original.component = SortedWorkspaceBrowser;
        return () => {
          if (original.component === SortedWorkspaceBrowser) original.component = Browser;
        };
      });
    },
  };
}
