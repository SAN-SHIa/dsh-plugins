import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const typeSource = readFileSync(new URL('../src/features/sidebar-type.js', import.meta.url), 'utf8').replaceAll('export function ', 'function ');
const source = typeSource + '\n' + readFileSync(new URL('../src/features/typography-sessions.js', import.meta.url), 'utf8').replace("import {sidebarType, sidebarTypeVariables} from './sidebar-type.js';\n", '').replace('export function createFeature', 'function createFeature') + '\nwindow.__ModuleLoader__.load({factory: createFeature});';

function row(options = {}) {
  return {
    isConnected: true, clicks: 0,
    closest: () => options.hidden ? {} : null,
    getClientRects: () => options.collapsed ? [] : [{}],
    visibility: options.visibility ?? 'visible',
    click() { this.clicks++; },
    ...options,
  };
}

function setup(rows = []) {
  let plugin;
  let queryCount = 0;
  const commands = [];
  const cleanup = [];
  let Style;
  vm.runInNewContext(source, {
    window: {__ModuleLoader__: {load(definition) {
      plugin = definition.factory(() => ({createElement: (...args) => args}));
    }}},
    document: {querySelector(selector) {
      assert.equal(selector, '.kB3qhq_root');
      queryCount++;
      return rows && {querySelectorAll(rowSelector) {
        assert.match(rowSelector, /data-row-key/);
        return rows;
      }};
    }},
    getComputedStyle: element => ({visibility: element.visibility}),
  });
  plugin.apply({
    slots: {
      inject: (_name, install) => install(),
      register: (_meta, component) => { Style = component; },
    },
    locale: {bind: () => key => key, register: () => () => {}},
    shortcuts: {register: command => {
      commands.push(command);
      return () => commands.splice(commands.indexOf(command), 1);
    }},
    effect: install => cleanup.push(install()),
  });
  return {commands, cleanup, css: Style()[2], queries: () => queryCount};
}

test('sidebar typography defines three shared tiers without changing row geometry', () => {
  const {css} = setup();
  for (const part of ['--local-sidebar-primary-size:14px', '--local-sidebar-secondary-size:12px', '--local-sidebar-time-size:11px',
    '.local-pins-heading', '.dsh-claude-date-header', '.dsh-claude-ws-menu-trigger', '.dsh-claude-ws-menu-label', '.Kjh-qa_sectionLabel', '.kB3qhq_newSessionLabel', '.dsh-claude-account-user']) assert.ok(css.includes(part));
  assert.ok(css.includes('font-weight: var(--local-sidebar-primary-weight, 400) !important'));
  assert.ok(css.includes('font-weight: var(--local-sidebar-secondary-weight, 400) !important'));
  assert.ok(css.includes('font-weight: var(--local-sidebar-time-weight, 400) !important'));
  assert.ok(css.includes('var(--local-sidebar-primary-line, 20px)'));
  assert.ok(css.includes('var(--local-sidebar-secondary-line, 15px)'));
  assert.doesNotMatch(css, /border-inline|@font-face/);
  assert.ok(css.includes('--local-sidebar-section-inset: 10px'));
  assert.ok(css.includes('left: calc(var(--local-sidebar-section-inset) - 6px) !important'));
  assert.ok(css.includes('gap: 5px !important'));
});

test('all three text tiers use semantic theme colors without light-only darkening', () => {
  const {css} = setup();
  for (const [tier, color] of [['primary', 'primary'], ['secondary', 'secondary'], ['time', 'tertiary']]) {
    assert.ok(css.includes('color: var(--local-sidebar-' + tier + '-color, var(--dsw-alias-label-' + color + ')) !important'));
  }
  assert.ok(css.includes('--local-sidebar-primary-color: var(--dsw-alias-label-caption)'));
  assert.doesNotMatch(css, /currentColor 65%|black/);
  assert.ok(css.includes('body[data-ds-dark-theme] .kB3qhq_root'));
  assert.ok(css.includes('body:not([data-ds-dark-theme]) .kB3qhq_root'));
  assert.ok(css.includes('var(--dsw-alias-label-primary) 85%, var(--dsw-alias-label-secondary)'));
  assert.ok(css.includes('var(--dsw-alias-label-primary) 80%, var(--dsw-alias-label-secondary)'));
  assert.ok(css.includes('(forced-colors: none) and (prefers-contrast: no-preference)'));
});

test('registers three macOS commands without querying on startup', () => {
  const state = setup();
  assert.equal(state.queries(), 0);
  assert.equal(state.commands.length, 3);
  state.commands.forEach((command, i) => {
    assert.equal(command.defaults['desktop:macos'].code, `Digit${i + 1}`);
    assert.deepEqual(Array.from(command.defaults['desktop:macos'].modifiers), ['primary']);
    assert.equal(command.defaults['web:macos'], undefined);
    assert.ok(command.regions.includes('editable'));
    assert.ok(command.regions.includes('terminal'));
  });
});

test('command IDs satisfy the native Desktop protocol', () => {
  for (const command of setup().commands) {
    assert.match(command.id, /^[a-z][a-zA-Z0-9-]*(?:\.[a-zA-Z][a-zA-Z0-9-]*)+$/u);
  }
});

test('installed Desktop protocol accepts definitions and rejects the old numeric IDs', {
  skip: !process.env.DSH_SHORTCUT_PROTOCOL_URL,
}, async () => {
  // Point this at protocol.js extracted from the installed application archive.
  const {parseShortcutDefinitions, effectiveShortcuts, initialShortcutConfig} = await import(process.env.DSH_SHORTCUT_PROTOCOL_URL);
  const definitions = JSON.parse(JSON.stringify(setup().commands.map(({id, defaults}) => ({id, defaults}))));
  const invalid = definitions.map((command, i) => ({...command, id: `local.sidebar.session.${i + 1}`}));
  assert.throws(() => parseShortcutDefinitions(invalid), /Invalid shortcut definition/);
  const parsed = parseShortcutDefinitions(definitions);
  const rows = effectiveShortcuts(parsed, initialShortcutConfig().document, 'desktop', 'macos');
  assert.equal(rows.length, 3);
  rows.forEach((item, i) => {
    assert.equal(item.issue, null);
    assert.deepEqual(item.conflicts, []);
    assert.equal(item.binding.code, `Digit${i + 1}`);
    assert.deepEqual(item.binding.modifiers, ['meta']);
  });
});

test('opens each session in rendered order, including offscreen rows', () => {
  const rows = [row(), row(), row()];
  const {commands} = setup(rows);
  commands.forEach(command => {
    const result = command.resolve({modal: null});
    assert.equal(result.status, 'handled');
    result.run();
  });
  assert.deepEqual(rows.map(item => item.clicks), [1, 1, 1]);
});

test('skips disconnected, hidden, collapsed, and invisible rows', () => {
  const target = row();
  const {commands} = setup([
    row({isConnected: false}), row({hidden: true}), row({collapsed: true}),
    row({visibility: 'hidden'}), row({visibility: 'collapse'}), target,
  ]);
  commands[0].resolve({modal: null}).run();
  assert.equal(target.clicks, 1);
  assert.equal(commands[1].resolve({modal: null}).status, 'blocked');
});

test('reads current order on each invocation', () => {
  const first = row(), second = row();
  const rows = [first, second];
  const {commands} = setup(rows);
  commands[0].resolve({modal: null}).run();
  rows.reverse();
  commands[0].resolve({modal: null}).run();
  assert.deepEqual([first.clicks, second.clicks], [1, 1]);
});

test('blocks dialogs but permits the sidebar navigation drawer', () => {
  const target = row();
  const {commands, queries} = setup([target]);
  assert.equal(commands[0].resolve({modal: 'dialog'}).status, 'blocked');
  assert.equal(queries(), 0);
  commands[0].resolve({modal: 'sidebar'}).run();
  assert.equal(target.clicks, 1);
});

test('handles empty sidebar and detached target safely', () => {
  assert.equal(setup(null).commands[0].resolve({modal: null}).status, 'blocked');
  assert.equal(setup().commands[0].resolve({modal: null}).status, 'blocked');
  const target = row();
  const result = setup([target]).commands[0].resolve({modal: null});
  target.isConnected = false;
  result.run();
  assert.equal(target.clicks, 0);
});

test('unregisters all commands when disposed', () => {
  const state = setup();
  for (const dispose of state.cleanup.reverse()) dispose();
  assert.equal(state.commands.length, 0);
});
