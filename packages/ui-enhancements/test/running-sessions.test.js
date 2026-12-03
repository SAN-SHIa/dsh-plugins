import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createFeature} from '../src/features/running-sessions.js';

// Static contract checks, not simulated DOM or visual verification.
const source = readFileSync(new URL('../src/features/running-sessions.js', import.meta.url), 'utf8');
test('equalizer remains an owner-scoped disposable style contribution', () => {
  assert.match(source, /ctx\.slots\.inject\('sidebar\.footer\.action', \(\) => ctx\.slots\.register/);
  assert.match(source, /id: 'local-running-sessions'/);
  assert.match(source, /React\.createElement\('style'/);
  assert.doesNotMatch(source, /MutationObserver|setInterval|requestAnimationFrame|querySelector/);
});
test('only the primary ongoing cell receives the equalizer in both row layouts', () => {
  assert.match(source, /svg\[data-state="ongoing"\]/);
  assert.match(source, /> \.JoiKIa_slot/);
  assert.match(source, /> \.JoiKIa_searchResultHeading > \.JoiKIa_slot/);
  assert.match(source, /:has\(> \$\{indicator\}\)/);
  assert.match(source, /\$\{cell\} > \$\{indicator\} \{\s*display: none;/);
  assert.doesNotMatch(source, /data-state="(?:warning|done|idle|error)"|visuallyHidden/);
});
test('four brand-colored bars remain centered in the original status seat', () => {
  assert.equal((source.match(/linear-gradient\(var\(--local-eq-\d\), var\(--local-eq-\d\)\)/g) || []).length, 4);
  for (const color of ['#115FB3', '#0095FD', '#00CBD4', '#6FE8DF']) assert.ok(source.includes(color));
  assert.doesNotMatch(source, /translate\(-3px|--dsh-workspace-indent|visibility: visible/);
  assert.match(source, /inset: 0;\s*margin: auto;/);
  assert.match(source, /\$\{cell\} \{\s*position: relative;\s*inset: auto;\s*\}/);
  assert.doesNotMatch(source, /margin-(?:left|right|inline)|padding|\.JoiKIa_title/);
  assert.match(source, /background-position: 0 50%, 4px 50%, 8px 50%, 12px 50%/);
  assert.match(source, /width: 14px/);
  assert.match(source, /height: 12px/);
  assert.match(source, /local-sidebar-equalizer 2\.4s steps\(6, end\) infinite/);
  const frames = [...source.matchAll(/background-size: ([^;]+);/g)];
  assert.equal(frames.length, 5);
  for (const [, sizes] of frames) {
    const bars = [...sizes.matchAll(/2px (\d+)px/g)];
    assert.equal(bars.length, 4);
    assert.ok(bars.every(([, height]) => Number(height) >= 4 && Number(height) <= 12));
  }
  assert.match(source, /pointer-events: none/);
  assert.doesNotMatch(source, /box-shadow:|border-inline|filter:|background-color:|\$\{row\}::/);
});
test('Claude trailing-status skin keeps the running slot out of title flow', () => {
  assert.ok(source.includes('body[data-dsh-claude-style]:not([data-dsh-claude-ongoing-side="left"])'));
  assert.ok(source.includes('[data-dsh-claude-row-status="active"] > .JoiKIa_slot:has(> ${indicator})'));
  assert.match(source, /\$\{claudeCell\} \{\s*position: absolute;/);
  assert.match(source, /inset-inline-start: auto;\s*inset-inline-end: 6px;/);
  assert.match(source, /top: 50%;\s*bottom: auto/);
  assert.match(source, /transform: translateY\(-50%\)/);
  // Visibility is left to the skin, which hides the trailing seat for hover actions.
  assert.doesNotMatch(source, /visibility:/);
});
test('hidden and occluded indicators pause without per-row observers or loops', () => {
  assert.match(source, /useSyncExternalStore\(subscribeVisibility, isHidden, serverHidden\)/);
  assert.match(source, /document\.addEventListener\('visibilitychange', notify\)/);
  assert.match(source, /document\.removeEventListener\('visibilitychange', notify\)/);
  assert.ok(source.includes("'equalizer'}, css)"));
  assert.ok(source.includes("hidden ? pausedCss : ''"));
  assert.match(source, /\[data-sidebar-collapsed\]/);
  // The skin's own "reduced" flag is a styling preference, not an accessibility
  // signal, so it must not freeze the equalizer; the OS preference still does.
  assert.doesNotMatch(source, /data-dsh-claude-motion/);
  assert.match(source, /\[role="treeitem"\]:hover > \*, \.JoiKIa_menuOpen > \*/);
  assert.doesNotMatch(source, /will-change|IntersectionObserver|MutationObserver|setInterval|setTimeout|requestAnimationFrame/);
});
test('reduced motion keeps a static equalizer; forced colors retain visible bars', () => {
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.match(source, /\$\{cell\}::before \{ animation: none; \}/);
  assert.match(source, /background-size: 2px 5px, 2px 10px, 2px 7px, 2px 4px/);
  assert.match(source, /forced-colors: active/);
  assert.match(source, /forced-color-adjust: none/);
  assert.equal((source.match(/--local-eq-\d: CanvasText/g) || []).length, 4);
});
test('visibility changes preserve the main CSS string and only replace the pause rule', () => {
  let component, hidden = false;
  const react = {Fragment: 'fragment', useSyncExternalStore: () => hidden,
    createElement: (type, props, ...children) => ({type, props, children})};
  createFeature(() => react).apply({slots: {inject: (_, fn) => fn(), register: (_, fn) => {component = fn;}}});
  const shown = component(); hidden = true; const asleep = component();
  assert.equal(shown.children[0].children[0], asleep.children[0].children[0]);
  assert.equal(shown.children[1].children[0], '');
  assert.match(asleep.children[1].children[0], /animation-play-state: paused/);
  assert.doesNotMatch(asleep.children[1].children[0], /@keyframes/);
});
