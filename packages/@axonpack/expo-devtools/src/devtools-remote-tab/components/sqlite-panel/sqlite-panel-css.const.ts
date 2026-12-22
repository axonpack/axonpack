/** What the SQLite panel needs on top of the Network and Storage CSS. Only rules they have no class for. */
export const SQLITE_PANEL_CSS = `
.axonpack-sqlite-query {
  flex: none;
  display: flex;
  align-items: flex-start;
  gap: 4px;
  padding: 4px 8px;
  border-bottom: 1px solid var(--line);
}
.axonpack-sqlite-query textarea {
  box-sizing: border-box;
  flex: 1;
  min-height: 44px;
  padding: 4px 6px;
  border: 1px solid var(--line);
  border-radius: 4px;
  outline: 0;
  background: none;
  color: var(--fg);
  font: 12px ui-monospace, SFMono-Regular, Menlo, monospace;
  resize: vertical;
}
.axonpack-sqlite-query textarea:focus { border-color: var(--link); }
.axonpack-sqlite-meta { padding: 0 8px; gap: 4px; color: var(--muted); white-space: nowrap; }
.axonpack-sqlite-schema {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.axonpack-sqlite-error {
  margin: 8px;
  padding: 8px 10px;
  border-radius: 4px;
  background: color-mix(in srgb, var(--net-red) 12%, transparent);
  color: var(--net-red);
  font: 12px ui-monospace, SFMono-Regular, Menlo, monospace;
  user-select: text;
  white-space: pre-wrap;
}
.axonpack-sqlite-null { color: var(--muted); font-style: italic; }
.axonpack-sqlite-row { cursor: pointer; }
.axonpack-sqlite-export { display: inline-flex; align-items: center; gap: 2px; text-decoration: none; }
.axonpack-sqlite-export::before { width: 14px; height: 14px; }
.axonpack-sqlite-row > span { font: 11px ui-monospace, SFMono-Regular, Menlo, monospace; }
.axonpack-sqlite-column { margin-right: auto; font-weight: 700; color: var(--fg); }
`;
