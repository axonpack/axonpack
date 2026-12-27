const LABELS = { android: 'Android', ios: 'iOS' } as const;

/**
 * Platform badges. Under a page title it lists every platform a package runs on; with `only`, it is
 * the "Only for:" tag under an API that runs on some of them. An API that runs everywhere gets none.
 */
export function Platforms({ android, ios, only }: { android?: boolean; ios?: boolean; only?: boolean }) {
  const shown = (['android', 'ios'] as const).filter((p) => ({ android, ios })[p]);
  return (
    <span className="not-prose my-1 inline-flex flex-wrap items-center gap-1.5 text-xs">
      {only && <span className="text-fd-muted-foreground">Only for:</span>}
      {shown.map((p) => (
        <span key={p} className="rounded-md border bg-fd-card px-2 py-0.5 font-medium">
          {LABELS[p]}
        </span>
      ))}
    </span>
  );
}
