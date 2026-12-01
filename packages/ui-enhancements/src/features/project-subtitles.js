import {sessionRowLayout} from './session-row-layout.js';
export function createFeature(require) {
  const React = require('react');
  const row = 'body[data-dsh-claude-style][data-dsh-claude-date-groups] .kB3qhq_root [data-row-key^="session:"]';
  const css = sessionRowLayout(row) + `
    ${row} > .dsh-claude-date-chip::before {
      content: '';
      position: absolute;
      inset-inline-start: 0;
      top: 2px;
      width: 11px;
      height: 11px;
      background: currentColor;
      -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 16 16%27%3E%3Cpath d=%27M1.5 4.5a1 1 0 0 1 1-1h3.2l1.3 1.5h6.5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.2%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E") center / contain no-repeat;
      mask: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 16 16%27%3E%3Cpath d=%27M1.5 4.5a1 1 0 0 1 1-1h3.2l1.3 1.5h6.5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.2%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E") center / contain no-repeat;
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
