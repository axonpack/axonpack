import { PassThrough } from "node:stream";

import { confirm, pickRows, requireTerminal } from "../pick.service";

const terminal = () =>
  Object.assign(new PassThrough(), {
    isTTY: true,
    rows: 24,
    setRawMode: jest.fn(),
  });

const TABLE = ["TITLE  ID", "One    a", "Two    b", "Three  c"];

test("without a terminal it asks for an id", () => {
  const pipe = Object.assign(new PassThrough(), { isTTY: false });
  expect(() => requireTerminal(pipe, terminal())).toThrow(
    "Which preview? Pass one or more ids, as in `preview unpublish task-1`, or run it in a terminal to pick from a list.",
  );
  expect(() => requireTerminal(terminal(), pipe)).toThrow("Which preview?");
  expect(() => requireTerminal(terminal(), terminal())).not.toThrow();
});

test("keys tick rows and enter gives the ticked ones, leaving raw mode", async () => {
  const input = terminal();
  const output = terminal();
  const picked = pickRows(TABLE, input, output);
  // space, down, down, space, enter
  input.write(" \x1b[B\x1b[B \r");
  await expect(picked).resolves.toEqual([0, 2]);
  expect(input.setRawMode).toHaveBeenNthCalledWith(1, true);
  expect(input.setRawMode).toHaveBeenLastCalledWith(false);
});

test("ctrl-c interrupts with nothing picked", async () => {
  const input = terminal();
  const picked = pickRows(TABLE, input, terminal());
  input.write("a\x03");
  await expect(picked).resolves.toBe("interrupt");
});

test("enter with nothing ticked picks the row under the cursor", async () => {
  const input = terminal();
  const picked = pickRows(TABLE, input, terminal());
  input.write("\x1b[B\r");
  await expect(picked).resolves.toEqual([1]);
});

test("the confirm takes y or yes, and nothing else", async () => {
  for (const [answer, yes] of [
    ["y", true],
    ["Yes", true],
    ["", false],
    ["n", false],
  ] as const) {
    const input = terminal();
    const asked = confirm("Unpublish these 2 previews?", input, terminal());
    input.write(`${answer}\n`);
    await expect(asked).resolves.toBe(yes);
  }
});
