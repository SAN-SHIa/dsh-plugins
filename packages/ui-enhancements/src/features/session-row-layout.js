// One geometry for native date-view rows and the pinned projection.
// Only CSS is shared: host menus, selection and remote decorations keep ownership.
import {sidebarType} from './sidebar-type.js';

export function folderIconMask() {
  return `url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 16 16%27%3E%3Cpath d=%27M1.5 4.5a1 1 0 0 1 1-1h3.2l1.3 1.5h6.5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.2%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")`;
}

export function sessionRowLayout(row) {
  return `
    /* Extend the painted row 2px left and 6px right. Compensate the
       content insets so title, badges and timestamp retain their positions. */
    ${row} {
      position: relative !important;
      display: flex !important;
      box-sizing: border-box !important;
      height: 44px !important;
      min-height: 44px !important;
      border-inline: 1px solid transparent !important;
      border-radius: 6px !important;
      padding: 5px 14px 19px 28px !important;
      width: calc(100% + 8px) !important;
      margin: 0 -6px 0 -2px !important;
      gap: 0 !important;
      align-items: center !important;
      background-clip: padding-box;
    }
    ${row} > .local-pins-text { display: contents; }
    ${row} .JoiKIa_title {
      flex: 1 1 auto !important;
      min-width: 0;
      margin: 0 !important;
      ${sidebarType('primary')}
    }
    ${row} > .JoiKIa_slot {
      position: absolute !important;
      inset: 5px auto auto 7px !important;
      width: 16px !important;
      height: 20px !important;
      margin: 0 !important;
      transform: none !important;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    /* Remote badges use the left gutter. Running bars keep the right seat. */
    ${row}:has(> .JoiKIa_slot > svg[data-state="ongoing"]) { padding-right: 36px !important; }
    ${row} > .JoiKIa_slot:has(> svg[data-state="ongoing"]) {
      inset: 5px 14px auto auto !important;
    }
    ${row} > :is(.JoiKIa_rowResting, .JoiKIa_rowActions) {
      position: static !important;
      align-self: center !important;
      height: 20px !important;
      margin: 0 0 0 6px !important;
      flex: none;
    }
    ${row} :is(.dsh-claude-date-chip, .local-pins-project) {
      display: block !important;
      position: absolute !important;
      position-anchor: auto;
      inset: 26px 14px auto 28px !important;
      width: auto !important;
      max-width: none !important;
      max-inline-size: none !important;
      min-width: 0;
      box-sizing: border-box;
      height: 15px;
      margin: 0 !important;
      padding: 0 0 0 15px !important;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
      ${sidebarType('secondary')}
    }
    /* Reuse the host's relative updatedAt label; no extra session subscription
       or timer. Keep it visible on the project line when hover actions appear. */
    ${row} > .JoiKIa_rowResting { display: contents !important; }
    /* Only hide the passive badge; keep the permission-aware unpin button
       in the host action strip for hover, keyboard focus and touch controls. */
    ${row} > .JoiKIa_rowResting > .JoiKIa_pinIndicator { display: none !important; }
    ${row} .JoiKIa_timestamp {
      display: block !important;
      position: absolute !important;
      inset: 26px 14px auto auto !important;
      height: 15px;
      max-width: 5em;
      margin: 0 !important;
      ${sidebarType('time')}
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-align: end;
    }
    ${row}:has(.JoiKIa_timestamp) :is(.dsh-claude-date-chip, .local-pins-project) {
      inset-inline-end: 78px !important;
    }
    @media (hover: hover) {
      ${row}:is(:hover, .JoiKIa_menuOpen) > .JoiKIa_rowResting > :not(.JoiKIa_timestamp) { display: none !important; }
      html[data-input-modality="keyboard"] ${row}:focus-within > .JoiKIa_rowResting > :not(.JoiKIa_timestamp) { display: none !important; }
    }
    ${row} .local-pins-folder {
      position: absolute; left: 0; top: 2px; width: 11px; height: 11px;
    }
  `;
}
