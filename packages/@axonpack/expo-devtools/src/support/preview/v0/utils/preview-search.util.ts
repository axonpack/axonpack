/** Whether a preview row matches the panel's filter: its title, id or branch, any case. */
export function matchesPreviewSearch(
  preview: { id: string; entry: { title?: string; branch?: string | null } },
  search: string
): boolean {
  const text = search.trim().toLowerCase();
  if (!text) return true;
  return [preview.entry.title, preview.id, preview.entry.branch].some((field) =>
    field?.toLowerCase().includes(text)
  );
}
