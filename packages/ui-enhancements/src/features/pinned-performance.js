// Pure projections: retain identities when visible fields are unchanged.
export function createPinnedSelectors() {
  const same = (a, b) => a.length === b.length && a.every((v, i) => Object.is(v, b[i]));
  return {
    order(pins, archived) {
      const excluded = new Set(archived);
      const wanted = [...new Set(pins)].filter(id => !excluded.has(id));
      let previous = [], keys = [];
      return state => {
        const visible = [];
        const nextKeys = [];
        for (const id of wanted) {
          const row = state.byId[id];
          if (!row || row.origin === 'subagent' || (row.blank && !(row.retainedBy?.mainView > 0))) continue;
          // Missing/invalid timestamps sort last; equal times keep host pin order.
          const time = Number.isFinite(row.updatedAt) ? row.updatedAt : -Infinity;
          visible.push({id, time}); nextKeys.push(id, time);
        }
        if (same(keys, nextKeys)) return previous;
        keys = nextKeys;
        const sorted = visible.sort((a, b) => a.time === b.time ? 0 : a.time > b.time ? -1 : 1).map(row => row.id);
        if (!same(previous, sorted)) previous = sorted;
        return previous;
      };
    },
    row(id) {
      let previous, fields = [];
      return state => {
        const row = state.byId[id];
        if (!row) { previous = undefined; fields = []; return previous; }
        const next = [row.id, row.title, row.cwd, row.blank, row.running, row.updatedAt, (row.retainedBy?.mainView ?? 0) > 0];
        if (!previous || !same(fields, next)) {
          fields = next;
          previous = {id: next[0], title: next[1], cwd: next[2], blank: next[3], running: next[4],
            updatedAt: next[5], retainedBy: {mainView: next[6] ? 1 : 0}};
        }
        return previous;
      };
    },
    status(id) {
      let previous, fields = [];
      return state => {
        const status = state.get(id);
        if (!status) { previous = undefined; fields = []; return previous; }
        const next = [status.running, status.completionUnread, status.pendingInteraction?.kind];
        if (!previous || !same(fields, next)) {
          fields = next;
          previous = {running: next[0], completionUnread: next[1],
            pendingInteraction: next[2] === undefined ? undefined : {kind: next[2]}};
        }
        return previous;
      };
    },
    children(id) {
      let previous = [];
      return state => {
        const catalog = state.projectionsBySession[id]?.values.subagentCatalog || [];
        let changed = catalog.length !== previous.length;
        // Check in O(children), allocate only on an actual change. No joined id
        // strings, repeated split/includes, or quadratic membership scans.
        for (let i = 0; !changed && i < catalog.length; i++) {
          const child = catalog[i];
          changed = child.id !== previous[i].id || state.byId[child.id]?.running !== previous[i].running;
        }
        if (changed) previous = catalog.map(child => ({id: child.id, running: state.byId[child.id]?.running}));
        return previous;
      };
    },
  };
}

export function countRunningChildren(children, statuses) {
  let count = 0;
  for (const child of children) if ((statuses.get(child.id)?.running ?? child.running) === true) count++;
  return count;
}

// Shared across pinned rows; each workspace membership is indexed once per
// items-array revision. Weak references do not retain previous snapshots.
export function createWorkspaceLookup() {
  const revisions = new WeakMap();
  return (state, id) => {
    let index = revisions.get(state.items);
    if (!index) {
      index = new Map();
      for (const workspace of state.items) for (const member of workspace.sessionIds) {
        if (!index.has(member)) index.set(member, workspace);
      }
      revisions.set(state.items, index);
    }
    return index.get(id);
  };
}

// Demand-driven, shared minute clock. No timer while hidden or unsubscribed.
export function createMinuteClock({now = () => Date.now(), doc = () => globalThis.document,
  schedule = (fn, delay) => setTimeout(fn, delay), cancel = id => clearTimeout(id)} = {}) {
  const listeners = new Set();
  let value = Math.floor(now() / 60000) * 60000;
  let timer = null, document;
  const stop = () => { if (timer !== null) cancel(timer); timer = null; };
  const update = () => {
    const next = Math.floor(now() / 60000) * 60000;
    if (next === value) return;
    value = next;
    for (const fn of listeners) fn();
  };
  const arm = () => {
    if (timer !== null || !listeners.size || document?.hidden) return;
    timer = schedule(() => { timer = null; update(); arm(); }, 60000 - (now() % 60000));
  };
  const visibility = () => { stop(); if (!document?.hidden) { update(); arm(); } };
  return {
    getSnapshot: () => value,
    idleSubscribe: () => () => {},
    subscribe(fn) {
      listeners.add(fn);
      if (listeners.size === 1) {
        document = doc();
        document?.addEventListener('visibilitychange', visibility);
      }
      update(); arm();
      return () => {
        listeners.delete(fn);
        if (!listeners.size) {
          stop(); document?.removeEventListener('visibilitychange', visibility); document = undefined;
        }
      };
    },
  };
}
// Hide only duplicates represented by the mounted Pinned section. Search result
// rows have no session row key, and remain searchable. Hex-escape every codepoint
// instead of interpolating arbitrary session ids into a CSS attribute selector.
export function pinnedDuplicateCss(ids) {
  if (!ids.length) return '';
  const quote = value => [...value].map(c => '\\' + c.codePointAt(0).toString(16) + ' ').join('');
  const rows = ':is(' + [...new Set(ids)].sort().map(id => '[data-row-key="' + quote('session:' + id) + '"]').join(',') + ')';
  const scope = '.kB3qhq_root:has(.local-pins) [data-sidebar-list-area] ';
  // AnimatedRows adds single-child wrappers; hide those too to remove their
  // reserved height/margins, but never a tree/group containing other rows.
  const wrapper = ':not([role="tree"]):has(> ' + rows + '):not(:has(> :not(' + rows + ')))';
  return scope + rows + ', ' + scope + wrapper + '{display:none !important;}';
}
