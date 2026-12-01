// One geometry for native date-view rows and the pinned projection.
// Only CSS is shared: host menus, selection and remote decorations keep ownership.
export function folderIconMask() {
  return `url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 16 16%27%3E%3Cpath d=%27M1.5 4.5a1 1 0 0 1 1-1h3.2l1.3 1.5h6.5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z%27 fill=%27none%27 stroke=%27black%27 stroke-width=%271.2%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E")`;
}

export function sessionRowLayout(row) {
  return `
    ${row} {
      position: relative !important;
      display: flex !important;
      box-sizing: border-box !important;
      height: 44px !important;
      min-height: 44px !important;
      border-inline: 1px solid transparent !important;
      border-radius: 6px !important;
      padding: 5px 8px 19px 26px !important;
      margin: 0 !important;
      gap: 0 !important;
      align-items: center !important;
      background-clip: padding-box;
    }
    ${row} > .local-pins-text { display: contents; }
    ${row} .JoiKIa_title {
      flex: 1 1 auto !important;
      min-width: 0;
      margin: 0 !important;
      font-size: 13px !important;
      line-height: 20px !important;
    }
    ${row} > .JoiKIa_slot {
      position: absolute !important;
      inset: 5px auto auto 5px !important;
      width: 16px !important;
      height: 20px !important;
      margin: 0 !important;
      transform: none !important;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    /* Remote badges use the left gutter. Running bars keep the right seat. */
    ${row}:has(> .JoiKIa_slot > svg[data-state="ongoing"]) { padding-right: 30px !important; }
    ${row} > .JoiKIa_slot:has(> svg[data-state="ongoing"]) {
      inset: 5px 8px auto auto !important;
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
      inset: 26px 8px auto 26px !important;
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
      font-size: 11px !important;
      line-height: 15px !important;
      color: var(--dsw-alias-label-tertiary);
    }
    ${row} .local-pins-folder {
      position: absolute; left: 0; top: 2px; width: 11px; height: 11px;
    }
    ${row}[aria-selected="true"] :is(.dsh-claude-date-chip, .local-pins-project) {
      color: var(--dsw-alias-label-secondary);
    }
  `;
}
