// Browser-profile UI preferences; unavailable storage must never block navigation.
export function readSidebarExpanded(section) {
  try { return globalThis.localStorage?.getItem('local-ui.sidebar.' + section + '.expanded') !== 'false'; }
  catch { return true; }
}
export function writeSidebarExpanded(section, expanded) {
  try { globalThis.localStorage?.setItem('local-ui.sidebar.' + section + '.expanded', String(expanded)); }
  catch { /* Keep the in-memory interaction working when storage is unavailable. */ }
}
