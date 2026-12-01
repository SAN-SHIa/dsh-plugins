import {sessionRowLayout, folderIconMask} from './session-row-layout.js';
export function createFeature(require) {
  const React = require('react');
  const row = 'body[data-dsh-claude-style][data-dsh-claude-date-groups] .kB3qhq_root [data-row-key^="session:"]';
  const project = 'body[data-dsh-claude-style] .kB3qhq_root [data-row-key^="workspace:"]';
  const css = sessionRowLayout(row) + `
    /* Reuse the native folder seat. Keep its parent row's actions and chevron. */
    ${project} > .JoiKIa_folder {
      display: inline-flex !important;
      position: static !important;
      flex: 0 0 14px;
      width: 14px;
      height: 14px;
      order: -1;
      margin-inline: 0 6px;
      color: var(--dsw-alias-label-tertiary);
      background: currentColor;
      -webkit-mask: ${folderIconMask()} center / contain no-repeat;
      mask: ${folderIconMask()} center / contain no-repeat;
      pointer-events: none;
    }
    ${project} > .JoiKIa_folder > svg { display: none; }
    @media (forced-colors: active) {
      ${project} > .JoiKIa_folder { color: CanvasText; forced-color-adjust: none; }
    }

    ${row} > .dsh-claude-date-chip::before {
      content: '';
      position: absolute;
      inset-inline-start: 0;
      top: 2px;
      width: 11px;
      height: 11px;
      background: currentColor;
      -webkit-mask: ${folderIconMask()} center / contain no-repeat;
      mask: ${folderIconMask()} center / contain no-repeat;
    }
    ${row}[aria-selected="true"] > .dsh-claude-date-chip { color: var(--dsw-alias-label-secondary); }
  `;
  function ProjectSubtitles() {
    return React.createElement('style', {'data-local-project-subtitles': true}, css);
  }
  return {
    inject: ['slots'],
    apply(ctx) {
      ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
        name: 'sidebar.footer.action', id: 'local-project-subtitles', order: 1002,
      }, ProjectSubtitles));
    },
  };
}
