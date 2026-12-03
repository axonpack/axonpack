const timeline = (id: string) => `--axonpack-tab-${id}`;

/**
 * Ties each tab, its menu entry and » to the view timeline of its copy in the measuring row, which
 * is what shows a tab only while it fits (see `BAR_LAYOUT_CSS`). Built from the panels shown, not a
 * fixed list: a tab with no timeline stays collapsed, so a support's tab would never be seen.
 */
export function panelTimelinesCss(ids: string[]): string {
  return `.axonpack-panel-tabs {
  timeline-scope: ${ids.map(timeline).join(', ')};
}
@supports (animation-timeline: view()) {
${ids
  .map(
    (id) => `  .axonpack-panel-measure-tab[data-id="${id}"] {
    view-timeline: ${timeline(id)} inline;
  }
  .axonpack-panel-tab[data-id="${id}"],
  .axonpack-panel-menu-item[data-id="${id}"],
  .axonpack-panel-more[data-last="${id}"],
  .axonpack-panel-menu[data-last="${id}"] {
    animation-timeline: ${timeline(id)};
  }`
  )
  .join('\n')}
}
`;
}
