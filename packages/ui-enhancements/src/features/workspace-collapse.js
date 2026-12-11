import {readSidebarExpanded, writeSidebarExpanded} from './sidebar-preferences.js';
import {mountWorkspaceCollapse} from './workspace-collapse-control.js';
export function createFeature(require) {
  const React = require('react');
  const css = `
    .kB3qhq_root [data-local-workspace-collapse] > [data-sidebar-workspace-header] {position:relative;padding-inline-start:var(--local-sidebar-section-inset,10px) !important;anchor-scope:--local-workspace-menu,--local-workspace-label;}
    .kB3qhq_root [data-local-workspace-collapse] > [data-sidebar-workspace-header] .dsh-claude-ws-menu-trigger {left:calc(var(--local-sidebar-section-inset,10px) - 6px) !important;anchor-name:--local-workspace-menu;}
    .kB3qhq_root [data-local-workspace-collapse] > [data-sidebar-workspace-header] :is(.Kjh-qa_sectionLabel,[data-dsh-claude-ws-label]) {anchor-name:--local-workspace-label;}
    .kB3qhq_root [data-local-workspace-collapse] .dsh-claude-ws-menu-caret {display:none !important;}
    .local-workspace-collapse {position:absolute;left:anchor(--local-workspace-menu right, anchor(--local-workspace-label right, 100px));top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;justify-content:center;width:24px;height:28px;padding:0;border:0;border-radius:4px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;}
    .local-workspace-collapse:hover {background:var(--dsw-alias-interactive-bg-hover);}
    .local-workspace-collapse:focus-visible {outline:2px solid currentColor;outline-offset:-2px;}
    .local-workspace-collapse[aria-expanded=true] svg {transform:rotate(90deg);}
    .kB3qhq_root [data-local-workspace-collapse][data-local-workspace-folded] {height:auto !important;min-height:0 !important;flex:none !important;}
    .kB3qhq_root [data-local-workspace-folded] > [data-sidebar-list-area] {display:none !important;}
  `;
  return {
    inject: ['slots', 'locale'],
    apply(ctx) {
      let expanded = readSidebarExpanded('workspace');
      ctx.effect(() => ctx.locale.register('localWorkspaceCollapse', {
        en: {collapse: 'Collapse workspace list', expand: 'Expand workspace list'},
        zh: {collapse: '收起工作区列表', expand: '展开工作区列表'},
      }));
      function CollapseControl({wide, t}) {
        const anchor = React.useRef(null);
        React.useLayoutEffect(() => {
          if (!wide) return;
          return mountWorkspaceCollapse(anchor.current?.closest('.kB3qhq_root'), {
            label: open => t(open ? 'collapse' : 'expand'),
            getExpanded: () => expanded, setExpanded: value => {expanded = value; writeSidebarExpanded('workspace', value);},
          });
        }, [wide, t]);
        return React.createElement(React.Fragment, null,
          React.createElement('span', {ref: anchor, hidden: true}),
          React.createElement('style', {'data-local-workspace-collapse-style': true}, css));
      }
      ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
        name: 'sidebar.footer.action', id: 'local-workspace-collapse', locale: 'localWorkspaceCollapse', order: 1003,
      }, CollapseControl));
    },
  };
}
