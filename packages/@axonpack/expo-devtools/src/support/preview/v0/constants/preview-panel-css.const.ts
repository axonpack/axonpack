/**
 * What the Preview panel adds to the Network panel's styles, which it uses for the bar, the tables
 * and the pane. Sizes follow that panel: 12px text, 21px rows, 11px chips. The tables are container
 * queried, so a narrow window or an open pane drops the columns that matter least instead of
 * scrolling sideways, and below 560px an open pane takes the whole width.
 */
export const PREVIEW_PANEL_CSS = `
.axonpack-pv { container: pv / inline-size; }
.axonpack-pv .axonpack-net-main { container: pv-main / inline-size; }
.axonpack-pv .axonpack-net-body { container: pv-list / inline-size; }
.axonpack-pv-strip {
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 2px 6px 2px 10px;
  border-bottom: 1px solid var(--line);
}
.axonpack-pv-now {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex: 0 1 auto;
  min-width: 60px;
  max-width: 45%;
  overflow: hidden;
  white-space: nowrap;
}
.axonpack-pv-now-title { font-weight: 600; overflow: hidden; text-overflow: ellipsis; }
.axonpack-pv-now-where { color: var(--muted); overflow: hidden; text-overflow: ellipsis; }
.axonpack-pv-chips { display: flex; gap: 4px; min-width: 0; overflow: hidden; }
.axonpack-pv-chip {
  flex: none;
  padding: 0 6px;
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--muted);
  font-size: 11px;
  line-height: 15px;
  white-space: nowrap;
}
.axonpack-pv-chip[data-tone="active"] { border-color: var(--net-success); color: var(--net-success); }
.axonpack-pv-chip[data-tone="warning"] { border-color: var(--net-pending); color: var(--net-pending); }
.axonpack-pv-chip[data-tone="error"] { border-color: var(--net-red); color: var(--net-red); }
.axonpack-pv-strip .axonpack-net-spacer { flex: 1; }
.axonpack-pv-busy { color: var(--muted); font-size: 11px; white-space: nowrap; }
.axonpack-pv-error {
  flex: none;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  padding: 4px 10px;
  border-bottom: 1px solid var(--line);
  background: color-mix(in srgb, var(--net-red) 12%, transparent);
}
.axonpack-pv-error strong { color: var(--net-red); font-weight: 600; }
.axonpack-pv-error span { color: var(--muted); }
.axonpack-pv-views { flex: none; gap: 2px; padding: 0 4px; }
.axonpack-pv-views .axonpack-net-type { margin: 2px 0; }
.axonpack-pv-count { margin-left: 4px; opacity: 0.7; font-weight: 400; }
.axonpack-pv .axonpack-net-row { cursor: default; }
.axonpack-pv .axonpack-net-row > span { padding: 0 6px; }
.axonpack-pv-group {
  display: flex !important;
  align-items: baseline;
  gap: 8px;
  padding: 10px 6px 3px;
  border-bottom: 1px solid var(--line);
}
.axonpack-pv-group strong { font-weight: 600; }
.axonpack-pv-group span {
  min-width: 0;
  overflow: hidden;
  color: var(--muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.axonpack-pv-group button { flex: none; }
.axonpack-pv-group .axonpack-net-spacer { flex: 1; }
.axonpack-pv-status { display: flex !important; align-items: center; gap: 5px; }
.axonpack-pv-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--muted); }
.axonpack-pv-dot[data-tone="success"] { background: var(--net-success); }
.axonpack-pv-dot[data-tone="pending"] { background: var(--net-pending); }
.axonpack-pv-dot[data-tone="error"] { background: var(--net-red); }
.axonpack-pv-progress {
  flex: 1;
  min-width: 24px;
  max-width: 60px;
  height: 3px;
  border-radius: 2px;
  background: var(--line);
}
.axonpack-pv-progress > i { display: block; height: 100%; border-radius: 2px; background: var(--link); }
.axonpack-pv-sub { color: var(--muted); margin-left: 6px; }
.axonpack-pv-mark { color: var(--net-success); font-size: 11px; font-weight: 600; }
.axonpack-pv-act { display: flex !important; align-items: center; justify-content: flex-end; }
.axonpack-pv-act .axonpack-nav-text-button { height: 17px; margin: 0; padding: 0 7px; font-size: 10.5px; }
.axonpack-pv .axonpack-net-row[data-selected] .axonpack-nav-text-button,
.axonpack-pv .axonpack-net-row[data-selected] .axonpack-pv-sub,
.axonpack-pv .axonpack-net-row[data-selected] .axonpack-pv-mark { color: inherit; border-color: currentColor; }
.axonpack-pv-dim { opacity: 0.55; }
.axonpack-pv-quiet {
  margin: 0;
  padding: 28px 16px;
  color: var(--muted);
  text-align: center;
}
.axonpack-pv-quiet strong { display: block; margin-bottom: 4px; color: var(--fg); font-weight: 600; }
.axonpack-pv-quiet code { font: 11px ui-monospace, Menlo, Consolas, monospace; }
.axonpack-pv-hint { margin: 0; padding: 6px; color: var(--muted); }
.axonpack-pv-hint[data-tone="danger"] { color: var(--net-red); }
.axonpack-pv-hosts { max-width: 560px; padding: 0 0 12px; }
.axonpack-pv-host {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 21px;
  padding: 0 0 0 6px;
}
.axonpack-pv-host:hover { background: var(--hover); }
.axonpack-pv-host .axonpack-pv-sub { margin-left: 0; font-size: 11px; }
.axonpack-pv-host .axonpack-net-spacer { flex: 1; }
.axonpack-pv-host .axonpack-net-button { min-width: 24px; height: 21px; }
.axonpack-pv-add { display: flex; align-items: center; gap: 4px; padding: 6px 6px 0; }
.axonpack-pv-add .axonpack-net-filter { flex: 0 1 260px; }
.axonpack-pv-add-note { margin: 0; padding: 3px 6px 0; color: var(--muted); font-size: 11px; }
.axonpack-pv-add-note[data-error] { color: var(--net-red); }
.axonpack-pv-question {
  margin: 8px 12px;
  padding: 8px 10px;
  border: 1px solid var(--net-pending);
  border-radius: 6px;
}
.axonpack-pv-question p { margin: 4px 0 8px; color: var(--muted); }
.axonpack-pv-question .axonpack-nav-text-button { margin: 0 6px 0 0; }
.axonpack-pv-previews {
  grid-template-columns:
    minmax(140px, 2fr) minmax(70px, 0.8fr) minmax(80px, 0.8fr) minmax(80px, 1fr) 140px 130px 78px;
}
.axonpack-pv-servers {
  grid-template-columns: minmax(160px, 2fr) minmax(80px, 1fr) minmax(170px, 1.4fr) 70px;
}
@container pv-list (max-width: 820px) {
  .axonpack-pv-previews {
    grid-template-columns: minmax(140px, 2fr) minmax(80px, 1fr) 130px 110px 78px;
  }
  .axonpack-pv-previews [data-col="id"],
  .axonpack-pv-previews [data-col="env"] { display: none !important; }
}
@container pv-list (max-width: 560px) {
  .axonpack-pv-previews { grid-template-columns: minmax(120px, 1fr) 120px 78px; }
  .axonpack-pv-previews [data-col="branch"],
  .axonpack-pv-previews [data-col="time"] { display: none !important; }
  .axonpack-pv-servers { grid-template-columns: minmax(120px, 1fr) 120px 70px; }
  .axonpack-pv-servers [data-col="branch"] { display: none !important; }
}
@container pv (max-width: 640px) {
  .axonpack-pv-chips { display: none; }
}
@container pv-main (max-width: 560px) {
  .axonpack-pv-paned .axonpack-net-body,
  .axonpack-pv-paned .axonpack-net-resizer { display: none; }
}
`;
