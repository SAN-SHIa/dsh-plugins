# DSH UI Enhancements

Experimental UI enhancements for DSH 0.2.2-rc.5 (`dsh-ui-enhancements`, MIT). Default shortcuts and native glass are macOS Desktop-specific. DeepSeek search is separate and unchanged.

## Features and independent switches

Settings → Plugins → Local UI enhancements exposes eleven independently configurable features. All default to enabled. Switching off a feature disposes its own Cordis scope, unregistering its commands/listeners and removing its style/overlay contributions.

| Setting | Behavior |
| --- | --- |
| `workspaceRecency` | With Last updated, project folders follow the newest visible nonblank main session in each project. Empty projects follow active ones; equal timestamps retain registry order. Workspace Tree ranks parents by descendant activity while retaining host nesting. Manual restores registry folder order. This is a disposable browser projection; no registry order is written. It adapts the inspected host slot entry component while preserving its child ownership and view store; this version-sensitive seam requires revalidation after host upgrades. Restart Desktop after rebuilding local bundles so its advertised artifact revisions match the new bytes. Enabling or disabling this adapter also requires a page refresh because changing the existing entry component does not publish a slot-registry revision. |
| `workspaceCollapse` | Hides the skin’s original menu caret and adds one independent collapse arrow immediately after the Workspace view menu to collapse the entire list without changing project expansion, pins or the active session. Search and other header controls reveal the list. Disabling the feature restores visibility. The expanded state is stored locally and restored on reload or restart. No polling or observers. |
| `pinnedSessions` | A collapsible Pinned section remembers its expanded state locally across reloads and restarts. Above Workspaces, it opens pinned sessions across projects, even when their project is collapsed. Pinned rows use their natural height and the outer sidebar scrollport, rather than a nested viewport-height cap that cuts the last row. It follows descending session activity (updatedAt); equal times retain host pin order without rewriting stored pins. Passive pin badges are hidden in pinned and two-line date rows; unpin actions remain available on hover, keyboard focus and touch. Rows show host-derived session status and an inline second-line project subtitle; the hover card includes the full path. They share the workspace row classes, hover-card primitive, context-menu button, and permission-aware host actions; third-party decorations exclusive to the workspace tree are not duplicated. Native Workspace-list duplicates (and single-row animation wrappers) are hidden only while their Pinned projection is mounted. Unpinning or disabling the feature restores them; project membership and search results are unchanged. |
| `projectSubtitles` | In the Claude Style date view, the project name moves from the end of each row to a second line under the title, with a folder icon. The host's relative activity time is right-aligned on the project line, leaving the title line for status, pin, and hover actions. Rows share the pinned section's 44 px height, consistent content coordinates; the painted row extends 2 px left and 6 px right without shifting content. Remote badges occupy a separate left gutter without shifting titles. Workspace-group headings reuse the same folder glyph as pinned and date-view subtitles, preserving native expansion and action controls. |
| `typographySessions` | The sidebar uses the platform UI font and native language fallbacks. A shared type scale in `src/features/sidebar-type.js` uses weight 450 at 14/20 px for primary labels (sessions, workspace names, navigation, account), and regular weight (400) at 12/15 px for section headings (Pinned, Workspace, date groups) and project subtitles, and 11/15 px for time. All size/line-height values resolve through the same sidebar CSS variables; independently enabled row features retain the same fallback scale. Text colors follow the host primary/secondary/tertiary label tokens for the same three tiers in both themes; there is no light-only black mix or selected-project recoloring. Primary text gently blends host primary/secondary label colors: 85%/15% in light mode and 80%/20% in dark mode, except under increased contrast or forced-colors preferences. Archived/disabled rows retain caption emphasis and system forced colors remain enabled. Geometry is owned by the shared session-row layout, not typography; this avoids conflicting padding overrides. Command + 1/2/3 selects the first three rendered sidebar sessions on macOS Desktop. |
| `sidebarGlass` | Uses a light tint over native macOS vibrancy in the wide sidebar, a 6 px scrollbar with a softer thumb, and 12 px left corners on the adjacent macOS content panel. Selected sessions use a subtle neutral tint and a 1 px inset boundary (5% label tint in light mode, 7% in dark mode), distinct from the 3% hover tint. Drawers, content, and accessibility contrast/transparency modes retain the host appearance. |
| `completedSessions` | Enlarges the primary completed-but-unread dot to 9 px, with an orange fill and a subtle 2 px ring. Dark mode uses a brighter orange; forced colors use the system palette. No animation, polling, state mutations, or layout shift; pending/running/remote indicators are untouched. |
| `runningSessions` | Replaces the leading spinner with four ByteDance-colored 2 px bars in a 14 × 12 px drawing, including search results. The drawing stays centered in the original spinner seat, with no optical translation or relocation to the left gutter. The shared two-line layout puts running bars 8 px from the row's end on the title line; other host rows retain their original status layout. The skin still hides the seat when hover actions need that area. This leaves the left gutter available to remote/workspace icons. A low-power 2.4 s stepped cycle varies their heights out of phase (10 distinct visual updates/s by design, not a measured frame-rate guarantee); no rail, glow, label, or row fill is added. Pending interactions retain priority; archived and blank rows stay unchanged. Selection, focus, drag markers, and screen-reader status labels remain host-owned. Reduced motion shows a static equalizer; forced colors use CanvasText. |
| `fileTooltips` | Shows a local link's target path on hover after 100 ms. Web links are excluded. |
| `closePriority` | The existing close-page command closes the right sidebar page or collapses the sidebar before falling back to closing the window. |
| `sidechatShortcut` | Command + Option + S opens Side Chat when that tab is available. Better Sidebar is optional; its absence does not disable other features. |

Session shortcuts use current rendered order, including rows outside the scroll viewport but excluding hidden/collapsed rows. The original row click handler retains archived-session restrictions. All shortcut command IDs are preserved from the corrected previous implementations, so custom shortcut overrides remain valid. Dialogs block session/Side Chat switching.

## Architecture

- `src/client.js`: orchestration and live host-config reconciliation through `configForms`.
- `src/features/`: independently injected and disposable feature implementations.
- `src/host.js`: one host entry and ten settings, using DSH's Schemastery runtime.
- `scripts/build.js`: dependency-free deterministic bundler that creates the checked-in `client.js` artifact. Edit sources, then build; do not edit the artifact directly.

No data polling, mutation observer, JavaScript animation loop, or font download is added. Pinned rows project only displayed summary/status fields; token counters and unrelated metadata preserve selector identity. Workspace ownership is indexed once per immutable items snapshot, and child running counts use a linear pass rather than repeated string splitting. The pinned section uses a demand-driven shared minute timer: it unsubscribes when empty, collapsed or reconnecting, cancels the timer while the document is hidden, and refreshes immediately on becoming visible. The equalizer uses one document visibility subscription per mounted stylesheet (removed on unmount), not one per row. Visibility toggles change only a separate pause rule; the main animation stylesheet remains stable. Hidden documents, collapsed sidebars, Claude hover/menu-hidden status cells, pause the CSS animation. System reduced motion removes it. Step timing reduces distinct background-size values compared with continuous interpolation; background-size is still paint-bound, and no CPU/GPU or frame-time improvement has been measured. No permanent `will-change` layers are allocated. The equalizer follows the host's primary status using CSS only; it does not query or retain Sessions. Its absolutely positioned pseudo-element is centered in the existing status cell and disappears with the running state or plugin scope. Session shortcuts query only the sidebar, on demand. File tooltips arm one 100 ms timer per hovered file and listen for scroll only while pending or shown; moving between children of the same link keeps the timer. Native window vibrancy still has its usual rendering cost.

## Install / 安装

Download `dsh-ui-enhancements-1.0.0.tgz` from this repository's Releases, then install through the DSH plugin manager or:

```sh
dsh plugin --profile desktop add /absolute/path/to/dsh-ui-enhancements-1.0.0.tgz
```

Restart Desktop once. **Do not enable alongside `@local/ui-enhancements` or the former five local UI plugins**: their command/entry IDs intentionally overlap. Disable/remove the old version before installing this replacement. This public source preparation does not change your current installed local version.

## Build and validation

```sh
node scripts/build.js
node --check client.js
node --test test/*.test.js
# Optional validation against protocol.js extracted from the installed DSH app:
DSH_SHORTCUT_PROTOCOL_URL=file:///absolute/path/to/protocol.mjs node --test test/*.test.js
```

The published package depends on `@deepseek-ai/schemastery`. React and client services come from DSH's ModuleLoader; do not bundle a second React runtime.

## Compatibility and activation

Running-state selectors target the inspected DSH `0.2.2-rc.5` build (`data-state="ongoing"` in the leading cell). The user-selected artwork palette is [ByteDance on BrandColorCode](https://www.brandcolorcode.com/bytedance): #115FB3, #0095FD, #00CBD4, #6FE8DF, left to right. Forced colors override all four with CanvasText. The palest bar is intentionally low-contrast on light backgrounds; the darker bars and original accessible status labels remain. Visual alignment and contrast under custom skins still need real-page verification. This is activity, not a health or progress guarantee. The glass selectors target the inspected DSH `0.2.2-rc.3` build; the other features originally targeted `0.2.2-rc.1`. Recheck after a DSH upgrade. Normal session selection uses `role="treeitem"` and `data-row-key="session:..."`; search-result selection uses the installed UI-workspace classes.

The plugin manager installs/selects this package and removes the five legacy bundles. After migration, restart the desktop app once to initialize a fresh client graph and native shortcut catalog. Automatic development HMR is not assumed.
