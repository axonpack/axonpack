import {
  PickerState,
  pickedRows,
  pickerKey,
  pickerStart,
  renderPicker,
} from "../picker.util";

const press = (state: PickerState, ...names: string[]) =>
  names.reduce((s, name) => pickerKey(s, { name }), state);

test("arrows (and j/k) move, wrapping at both ends", () => {
  const start = pickerStart(3);
  expect(press(start, "down").cursor).toBe(1);
  expect(press(start, "j", "j").cursor).toBe(2);
  expect(press(start, "down", "down", "down").cursor).toBe(0);
  expect(press(start, "up").cursor).toBe(2);
  expect(press(start, "k").cursor).toBe(2);
});

test("space ticks and unticks the row under the cursor", () => {
  const s = press(pickerStart(3), "down", "space");
  expect(s.ticked).toEqual([false, true, false]);
  expect(press(s, "space").ticked).toEqual([false, false, false]);
});

test("a ticks all, and unticks all when all are ticked", () => {
  const some = press(pickerStart(3), "space");
  const all = press(some, "a");
  expect(all.ticked).toEqual([true, true, true]);
  expect(press(all, "a").ticked).toEqual([false, false, false]);
});

test("enter confirms; esc cancels; ctrl-c interrupts; other keys do nothing", () => {
  const s = press(pickerStart(2), "space");
  expect(press(s, "return").done).toBe("confirm");
  expect(press(s, "escape").done).toBe("cancel");
  expect(pickerKey(s, { name: "c", ctrl: true }).done).toBe("interrupt");
  expect(press(s, "x", "c")).toEqual(s);
});

test("enter takes the ticked rows, or the row under the cursor when none is ticked", () => {
  expect(
    pickedRows(press(pickerStart(3), "space", "down", "down", "space")),
  ).toEqual([0, 2]);
  expect(pickedRows(press(pickerStart(3), "down"))).toEqual([1]);
});

test("draws a cursor and a box per row, and scrolls to keep the cursor in view", () => {
  const table = ["TITLE  ID", "One    a", "Two    b", "Three  c", "Four   d"];
  const s = press(pickerStart(4), "down", "space");
  expect(renderPicker(s, table, 24)).toEqual([
    "↑/↓ move  space tick  a tick all  enter unpublish  esc cancel  (1 of 4 ticked)",
    "      TITLE  ID",
    "  [ ] One    a",
    "> [x] Two    b",
    "  [ ] Three  c",
    "  [ ] Four   d",
  ]);
  const low = press(pickerStart(4), "up");
  expect(renderPicker(low, table, 5).slice(2)).toEqual([
    "  [ ] Three  c",
    "> [ ] Four   d",
  ]);
});
