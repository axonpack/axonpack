/** The primary-key glyph from the app's Material Icons font, drawn the way Storage draws its icons. */
const VPN_KEY =
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z'/></svg>";

/** What the SQLite panel needs on top of the Network and Storage CSS. Only rules they have no class for. */
export const SQLITE_PANEL_CSS = `
.axonpack-sto [data-material="vpn-key"] { --icon: url("data:image/svg+xml,${encodeURIComponent(VPN_KEY)}"); }
.axonpack-sqlite-grid > .axonpack-net-head { height: auto; }
.axonpack-sqlite-grid > .axonpack-net-head > span { flex-wrap: wrap; padding-top: 2px; padding-bottom: 2px; }
.axonpack-sqlite-grid .axonpack-net-sub { flex-basis: 100%; font-size: 10px; font-weight: 400; }
.axonpack-sqlite-pk { width: 12px; height: 12px; margin-right: 3px; vertical-align: -2px; color: #e5a50a; }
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
  min-height: 26px;
  height: 26px;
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
.axonpack-sqlite-null,
.axonpack-net-row > span.axonpack-sqlite-null { color: var(--muted); font-style: italic; }
.axonpack-sqlite-row { cursor: pointer; }
.axonpack-sqlite-export { display: inline-flex; align-items: center; gap: 2px; text-decoration: none; }
.axonpack-sqlite-export::before { width: 14px; height: 14px; }
.axonpack-sqlite-row > span { font: 11px ui-monospace, SFMono-Regular, Menlo, monospace; }
.axonpack-sqlite-column { margin-right: auto; font-weight: 700; color: var(--fg); }
`;
