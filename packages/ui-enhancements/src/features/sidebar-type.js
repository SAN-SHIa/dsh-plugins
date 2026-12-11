// Single source of truth; fallbacks also support independently enabled features.
export function sidebarType(tier) {
  const scale = {primary: [14, 20], secondary: [12, 15], time: [11, 15]};
  const [size, line] = scale[tier];
  const color = tier === 'time' ? 'tertiary' : tier;
  const weight = tier === 'primary' ? 450 : 400;
  return 'font-size: var(--local-sidebar-' + tier + '-size, ' + size + 'px) !important;' +
    'line-height: var(--local-sidebar-' + tier + '-line, ' + line + 'px) !important;' +
    'font-family: var(--local-sidebar-ui-font, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif) !important;' +
    'font-weight: var(--local-sidebar-' + tier + '-weight, ' + weight + ') !important;' +
    'color: var(--local-sidebar-' + tier + '-color, var(--dsw-alias-label-' + color + ')) !important;';
}

export function sidebarTypeVariables() {
  return '--local-sidebar-ui-font: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;' +
    '--local-sidebar-primary-size:14px;--local-sidebar-primary-line:20px;' +
    '--local-sidebar-secondary-size:12px;--local-sidebar-secondary-line:15px;' +
    '--local-sidebar-time-size:11px;--local-sidebar-time-line:15px;';
}
