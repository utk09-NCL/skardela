// The text of the Burrow puzzle type.
import type { KeyItem, Rule } from "../../shared/RuleList";
import { symbols } from "../symbols";

// The mark comes from "src/text/symbols.ts", so the text and the board show the same symbol.
const { mark } = symbols.burrow;

// "empty dig", "empty digs". The empty digs are the score of Burrow.
const emptyDigWord = (count: number) => (count === 1 ? "empty dig" : "empty digs");

// "1 empty dig", "4 empty digs".
const emptyDigCount = (count: number) => `${count} ${emptyDigWord(count)}`;

// "1 step", "3 steps".
const stepCount = (count: number) => `${count} ${count === 1 ? "step" : "steps"}`;

// The place of a square, for example "Row 2, column 3".
const place = (row: number, column: number) => `Row ${row}, column ${column}`;

export const burrow = {
  name: "Burrow",
  summary: "Dig to find the hidden moles. Each dig shows how far away the nearest one is.",
  // The three short rules show at all times. The rules key shows each kind of square.
  // The other rules are under "More rules".
  rules: [
    "Dig squares to find all the hidden moles.",
    "A dig with no mole shows the steps to the nearest mole: the rows apart plus the columns apart.",
    "Find all moles with the fewest empty digs.",
  ] satisfies Rule[],
  rulesKey: [
    { text: "not dug", sample: { fill: "green", symbol: "" } },
    { text: "steps to the nearest mole", sample: { fill: "empty", symbol: "3" } },
    { text: "a found mole", sample: { fill: "mole", symbol: "" } },
    { text: "marked", sample: { fill: "green", symbol: mark } },
    { text: "a rock", sample: { fill: "wall", symbol: "" } },
  ] satisfies KeyItem[],
  moreRules: {
    label: "More rules: steps, marks and rocks",
    rules: [
      "Steps go across and up or down, never diagonally.",
      "The number counts all moles, also the moles that you found. Thus a number never changes.",
      `A ${mark} helps you to remember that no mole is there. A mark is not a dig. Remove the ${mark} to dig the square.`,
      "Hard: a rock cannot be dug and never hides a mole. The steps count across a rock.",
    ] satisfies Rule[],
    controls: [
      `Mouse and touch: select "Dig" or "Mark ${mark}", then select a square.`,
      `Keyboard: the arrow keys move between the squares. Enter or Space does the action of the mode. X puts a ${mark} on a square or removes it.`,
      "There is no undo. Restart puts each square back to not dug.",
    ] satisfies Rule[],
    scoreRule: "Score: each empty dig. 0 is a perfect solve.",
  },
  // The score of a solve: the number of empty digs. The home page and the result card show it.
  score: emptyDigCount,
  scoreWord: emptyDigWord,
  // The board shows this symbol on a marked square.
  symbols: symbols.burrow,
  // The name of the board, for example "Burrow board, 6 by 6".
  boardLabel: (size: number) => `Burrow board, ${size} by ${size}`,
  boardHelp: `Use the arrow keys to move between the squares. Enter or Space does the action of the mode. X puts a ${mark} on a square or removes it.`,
  // The name of a square, for example "Row 2, column 3, not dug". "content" is one of "squares" below.
  square: (row: number, column: number, content: string) => `${place(row, column)}, ${content}`,
  squares: {
    notDug: "not dug",
    marked: "not dug, marked",
    steps: (steps: number) => `${stepCount(steps)} to a mole`,
    mole: "mole",
    rock: "rock",
  },
  // The two mode buttons under the board. Each button tells if its mode is selected.
  modeLabel: "Mode",
  modes: { dig: "Dig", mark: `Mark ${mark}` },
  // The short labels of the numbers under the stage, for example "Moles 1 of 3" and "Empty digs 4".
  // See "src/shared/StatusRow.tsx". A screen reader reads "moles" and "empty digs".
  metrics: { moles: "Moles", emptyDigs: "Empty digs" },
  molesValue: (found: number, total: number) => `${found} of ${total}`,
  moles: (found: number, total: number) => `Moles: ${found} of ${total}.`,
  emptyDigs: (count: number) => `Empty digs: ${count}.`,
  status: {
    // The text at the start and after a change of mode.
    modes: {
      dig: "Select a square to dig it.",
      mark: `Select a square to put a ${mark} on it or to remove it.`,
    },
    // The text after a dig, for example "Row 3, column 3. The nearest mole is 3 steps away. Empty digs: 1."
    steps: (row: number, column: number, steps: number, emptyDigs: number) =>
      `${place(row, column)}. The nearest mole is ${stepCount(steps)} away. Empty digs: ${emptyDigs}.`,
    // The text after a dig that finds a mole, for example "Row 2, column 5. You found a mole. Moles: 1 of 2."
    mole: (row: number, column: number, found: number, total: number) =>
      `${place(row, column)}. You found a mole. Moles: ${found} of ${total}.`,
    // The text after a mark, for example "Row 3, column 4 is marked."
    mark: (row: number, column: number, isMarked: boolean) =>
      `${place(row, column)} is ${isMarked ? "marked" : "not marked"}.`,
    // The text after a select that does nothing. See "Notice" in "machine.ts".
    notices: {
      dug: "This square is dug.",
      rock: "This square is a rock.",
      marked: `Remove the ${mark} to dig this square.`,
    },
    solved: (emptyDigs: number) => `You found all moles with ${emptyDigCount(emptyDigs)}.`,
  },
};
