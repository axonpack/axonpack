import { createInterface, emitKeypressEvents } from "node:readline";

import {
  Key,
  pickedRows,
  pickerKey,
  pickerStart,
  renderPicker,
} from "../../utils/cli/picker.util";

type Input = NodeJS.ReadableStream & {
  isTTY?: boolean;
  setRawMode?: (raw: boolean) => unknown;
};
type Output = NodeJS.WritableStream & {
  isTTY?: boolean;
  rows?: number;
};

/** The picker needs a terminal to read keys from; CI and AI agents pass ids instead. */
export function requireTerminal(
  input: Input = process.stdin,
  output: Output = process.stdout,
) {
  if (!input.isTTY || !output.isTTY)
    throw new Error(
      "Which preview? Pass one or more ids, as in `preview unpublish task-1`, or run it in a terminal to pick from a list. `preview list` shows the ids.",
    );
}

/**
 * Shows the rows as a checklist and resolves with the picked indexes, or how it was left: "cancel"
 * for Esc, "interrupt" for Ctrl-C.
 * `table` is the header and one line per row, as `preview list` prints them.
 */
export function pickRows(
  table: string[],
  input: Input = process.stdin,
  output: Output = process.stdout,
): Promise<number[] | "cancel" | "interrupt"> {
  let state = pickerStart(table.length - 1);
  let drawn = 0;
  const draw = () => {
    const lines = renderPicker(state, table, output.rows || 24);
    // Back to the picker's first line, and clear from there down.
    if (drawn > 0) output.write(`\x1b[${drawn}A\r\x1b[J`);
    output.write(`${lines.join("\n")}\n`);
    drawn = lines.length;
  };
  return new Promise((resolve) => {
    const onKey = (_: string, key: Key | undefined) => {
      state = pickerKey(state, key ?? {});
      if (!state.done) return draw();
      input.removeListener("keypress", onKey);
      input.setRawMode?.(false);
      input.pause();
      resolve(state.done === "confirm" ? pickedRows(state) : state.done);
    };
    emitKeypressEvents(input);
    input.setRawMode?.(true);
    input.on("keypress", onKey);
    input.resume();
    draw();
  });
}

/** y or yes goes ahead; anything else, Enter included, does not. */
export async function confirm(
  question: string,
  input: Input = process.stdin,
  output: Output = process.stdout,
): Promise<boolean> {
  const rl = createInterface({ input, output });
  try {
    const answer = await new Promise<string>((resolve) =>
      rl.question(`${question} [y/N] `, resolve),
    );
    return /^y(es)?$/i.test(answer.trim());
  } finally {
    rl.close();
  }
}
