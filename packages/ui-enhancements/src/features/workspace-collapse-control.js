// Reversible adapter around the host's stable workspace anchors; no polling.
export function mountWorkspaceCollapse(sidebar, {label, getExpanded, setExpanded}) {
  const header = sidebar?.querySelector('[data-sidebar-workspace-header]');
  const root = header?.parentElement;
  const list = root?.querySelector(':scope > [data-sidebar-list-area]');
  if (!header || !list || root.hasAttribute('data-local-workspace-collapse')) return () => {};
  const doc = header.ownerDocument;
  const button = doc.createElement('button');
  button.type = 'button'; button.className = 'local-workspace-collapse';
  const icon = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [name, value] of Object.entries({viewBox: '0 0 16 16', width: '12', height: '12',
    fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true'})) icon.setAttribute(name, value);
  const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'm6 4 4 4-4 4'); icon.append(path); button.append(icon);
  const oldId = list.getAttribute('id');
  if (!oldId) list.id = 'local-workspace-list-' + (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));
  button.setAttribute('aria-controls', list.id);
  root.setAttribute('data-local-workspace-collapse', '');
  const sync = () => {
    const expanded = getExpanded();
    root.toggleAttribute('data-local-workspace-folded', !expanded);
    button.setAttribute('aria-expanded', String(expanded));
    button.setAttribute('aria-label', label(expanded)); button.title = label(expanded);
  };
  const toggle = event => { event.stopPropagation(); setExpanded(!getExpanded()); sync(); };
  const reveal = event => {
    if (button.contains(event.target) || getExpanded()) return;
    if (!event.target.closest?.('button,input,[role="button"]')) return;
    setExpanded(true); sync();
  };
  button.addEventListener('click', toggle);
  header.addEventListener('click', reveal, true); header.addEventListener('focus', reveal, true);
  // Anchored controls must follow the title in DOM order for CSS anchor resolution.
  header.append(button); sync();
  return () => {
    button.removeEventListener('click', toggle);
    header.removeEventListener('click', reveal, true); header.removeEventListener('focus', reveal, true);
    if (button.contains(doc.activeElement)) header.querySelector('button:not(.local-workspace-collapse),input')?.focus();
    button.remove(); root.removeAttribute('data-local-workspace-folded'); root.removeAttribute('data-local-workspace-collapse');
    if (!oldId) list.removeAttribute('id');
  };
}
