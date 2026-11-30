/** The unpublish checklist. Pure, so every key can be tested without a terminal. */
export type PickerState = {
  cursor: number;
  ticked: boolean[];
  /** Set once Enter, Esc ("cancel") or Ctrl-C ("interrupt") ends the picker. */
  done?: "confirm" | "cancel" | "interrupt";
};

/** The parts of a readline keypress the picker reads. */
export type Key = { name?: string; ctrl?: boolean };

export const pickerStart = (rows: number): PickerState => ({
  cursor: 0,
  ticked: Array(rows).fill(false),
});

export function pickerKey(state: PickerState, key: Key): PickerState {
  const last = state.ticked.length - 1;
  if (key.ctrl && key.name === "c") return { ...state, done: "interrupt" };
  switch (key.name) {
    case "escape":
      return { ...state, done: "cancel" };
    case "return":
    case "enter":
      return { ...state, done: "confirm" };
    case "up":
    case "k":
      return { ...state, cursor: state.cursor > 0 ? state.cursor - 1 : last };
    case "down":
    case "j":
      return { ...state, cursor: state.cursor < last ? state.cursor + 1 : 0 };
    case "space":
      return {
        ...state,
        ticked: state.ticked.map((t, i) => (i === state.cursor ? !t : t)),
      };
    case "a": {
      const all = state.ticked.every(Boolean);
      return { ...state, ticked: state.ticked.map(() => !all) };
    }
    default:
      return state;
  }
}

/** The ticked rows, or the row under the cursor when none is ticked. */
export function pickedRows(state: PickerState): number[] {
  const ticked = state.ticked.flatMap((t, i) => (t ? [i] : []));
  return ticked.length > 0 ? ticked : [state.cursor];
}

export const PICKER_KEYS =
  "↑/↓ move  space tick  a tick all  enter unpublish  esc cancel";

/**
 * The picker's lines: the keys, the table's header, then the rows, each with a cursor and a box.
 * Only `height` lines are drawn, scrolled to keep the cursor in view, so a redraw never scrolls
 * the terminal.
 */
export function renderPicker(
  state: PickerState,
  [header, ...rows]: string[],
  height: number,
): string[] {
  const ticked = state.ticked.filter(Boolean).length;
  const room = Math.max(1, height - 3);
  const top = Math.min(
    Math.max(0, state.cursor - room + 1),
    Math.max(0, rows.length - room),
  );
  return [
    `${PICKER_KEYS}  (${ticked} of ${rows.length} ticked)`,
    `      ${header}`,
    ...rows
      .slice(top, top + room)
      .map(
        (row, i) =>
          `${top + i === state.cursor ? ">" : " "} [${state.ticked[top + i] ? "x" : " "}] ${row}`,
      ),
  ];
}
