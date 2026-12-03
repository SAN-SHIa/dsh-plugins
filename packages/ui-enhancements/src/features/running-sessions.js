export function createFeature(require) {
  const React = require('react');
  // DSH 0.2.2-rc.5: style only the owner's primary leading status.
  // Pending interactions outrank activity; archived/blank rows have no marker.
  const row = '.kB3qhq_root [role="treeitem"]:is([data-row-key^="session:"], [data-local-pinned-session], .JoiKIa_searchResultRow)';
  const indicator = 'svg[data-state="ongoing"]';
  const cell = `:is(${row} > .JoiKIa_slot, ${row} > .JoiKIa_searchResultHeading > .JoiKIa_slot):has(> ${indicator})`;
  // Preserve Claude's original trailing spinner seat (14x16, end 6px).
  // Never move this seat to the left gutter used by remote/workspace icons.
  const claudeCell = `body[data-dsh-claude-style]:not([data-dsh-claude-ongoing-side="left"]) ${row}[data-dsh-claude-row-status="active"] > .JoiKIa_slot:has(> ${indicator})`;
  // One document-level event subscription per mounted style, never per row.
  const subscribeVisibility = (notify) => {
    document.addEventListener('visibilitychange', notify);
    return () => document.removeEventListener('visibilitychange', notify);
  };
  const isHidden = () => document.hidden;
  const serverHidden = () => true;
  const pausedCss = `${cell}::before { animation-play-state: paused; }`;
  const css = `
    ${cell} {
      position: relative;
      inset: auto;
    }
    ${claudeCell} {
      position: absolute;
      inset-inline-start: auto;
      inset-inline-end: 6px;
      top: 50%;
      bottom: auto;
      width: 14px;
      height: 16px;
      transform: translateY(-50%);
    }
    ${cell} > ${indicator} {
      display: none;
    }
    ${cell}::before {
      content: '';
      position: absolute;
      inset: 0;
      margin: auto;
      width: 14px;
      height: 12px;
      pointer-events: none;
      /* Center in the original spinner seat, with no gutter relocation. */
      /* User-selected ByteDance palette: brandcolorcode.com/bytedance. */
      --local-eq-1: #115FB3;
      --local-eq-2: #0095FD;
      --local-eq-3: #00CBD4;
      --local-eq-4: #6FE8DF;
      background-image:
        linear-gradient(var(--local-eq-1), var(--local-eq-1)),
        linear-gradient(var(--local-eq-2), var(--local-eq-2)),
        linear-gradient(var(--local-eq-3), var(--local-eq-3)),
        linear-gradient(var(--local-eq-4), var(--local-eq-4));
      background-repeat: no-repeat;
      background-position: 0 50%, 4px 50%, 8px 50%, 12px 50%;
      background-size: 2px 5px, 2px 10px, 2px 7px, 2px 4px;
      /* Four keyframe intervals x six steps / 2.4s = 10 visual updates/s.
         Unlike continuous background-size interpolation, values hold between steps. */
      animation: local-sidebar-equalizer 2.4s steps(6, end) infinite;
    }
    @keyframes local-sidebar-equalizer {
      0%, 100% { background-size: 2px 5px, 2px 10px, 2px 7px, 2px 4px; }
      25% { background-size: 2px 9px, 2px 6px, 2px 4px, 2px 10px; }
      50% { background-size: 2px 6px, 2px 4px, 2px 12px, 2px 7px; }
      75% { background-size: 2px 4px, 2px 12px, 2px 6px, 2px 9px; }
    }
    [data-sidebar-collapsed] ${cell}::before {
      animation-play-state: paused;
    }
    @media (hover: hover) {
      ${claudeCell}:is([role="treeitem"]:hover > *, .JoiKIa_menuOpen > *)::before {
        animation-play-state: paused;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      ${cell}::before { animation: none; }
    }
    @media (forced-colors: active) {
      ${cell}::before {
        forced-color-adjust: none;
        --local-eq-1: CanvasText;
        --local-eq-2: CanvasText;
        --local-eq-3: CanvasText;
        --local-eq-4: CanvasText;
      }
    }
  `;
  function RunningSessionStyle() {
    const hidden = React.useSyncExternalStore(subscribeVisibility, isHidden, serverHidden);
    return React.createElement(React.Fragment, null,
      React.createElement('style', {'data-local-running-sessions': 'equalizer'}, css),
      React.createElement('style', {'data-local-running-pause': true}, hidden ? pausedCss : ''));
  }
  return {
    inject: ['slots'],
    apply(ctx) {
      ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
        name: 'sidebar.footer.action', id: 'local-running-sessions', order: 1002,
      }, RunningSessionStyle));
    },
  };
}
