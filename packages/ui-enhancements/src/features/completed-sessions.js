export function createFeature(require) {
  const React = require('react');
  // Only the host-owned primary completion/unread dot, never a nested remote
  // badge, hover card, running state or approval indicator. Keep its 16px seat.
  const row = '.kB3qhq_root [role="treeitem"]:is([data-row-key^="session:"], [data-local-pinned-session], .JoiKIa_searchResultRow)';
  const dot = ':is(' + row + ' > .JoiKIa_slot, ' + row + ' > .JoiKIa_searchResultHeading > .JoiKIa_slot) > [data-state="done"]';
  const css = `
    ${dot} {
      width: 9px !important;
      height: 9px !important;
      flex: none;
      border: 0 !important;
      border-radius: 50% !important;
      corner-shape: round;
      color: #c65a00 !important;
      background: currentColor !important;
      box-shadow: 0 0 0 2px color-mix(in srgb, currentColor 18%, transparent) !important;
      animation: none !important;
    }
    ${dot} > * { display: none; }
    body[data-ds-dark-theme] ${dot} { color: #ffad4d !important; }
    @media (forced-colors: active) {
      ${dot} { color: Highlight !important; forced-color-adjust: none; box-shadow: none !important; outline: 1px solid CanvasText; }
    }
  `;
  function CompletedStyle() {
    return React.createElement('style', {'data-local-completed-sessions': true}, css);
  }
  return {
    inject: ['slots'],
    apply(ctx) {
      ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
        name: 'sidebar.footer.action', id: 'local-completed-sessions', order: 1004,
      }, CompletedStyle));
    },
  };
}
