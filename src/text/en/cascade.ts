// The text of the Cascade puzzle type.
import type { KeyItem, Rule } from "../../shared/RuleList";
import { symbols } from "../symbols";

// The arrows come from "src/text/symbols.ts", so the text and the board show the same symbols.
// The lock is a drawing, not a symbol: see ".lock" in "src/shared/Board.module.css".
const { left, right } = symbols.cascade;

// "wrong run", "wrong runs". The wrong runs are the score of Cascade.
const wrongRunWord = (count: number) => (count === 1 ? "wrong run" : "wrong runs");

// "1 wrong run", "2 wrong runs".
const wrongRunCount = (count: number) => `${count} ${wrongRunWord(count)}`;

// The place of a switch, for example "Row 2, switch 1".
const place = (row: number, number: number) => `Row ${row}, switch ${number}`;

export const cascade = {
  name: "Cascade",
  summary: "Set the switches, then drop the balls. Each ball must land in its own bin.",
  // The three short rules show at all times. The rules key shows the arrows and the lock of a switch.
  // The other rules are under "More rules".
  rules: [
    "Before the first drop, select a switch to turn it left or right.",
    "Drop the balls one at a time. A ball goes the way that its switch points. Then that switch flips.",
    "Each ball must land in its bin: 1st, 2nd, 3rd or 4th. Make the fewest wrong runs.",
  ] satisfies Rule[],
  rulesKey: [
    { text: "points left", sample: { fill: "empty", symbol: left } },
    { text: "points right", sample: { fill: "empty", symbol: right } },
    { text: "locked", sample: { fill: "lock", symbol: "" } },
  ] satisfies KeyItem[],
  moreRules: {
    label: "More rules: runs, flips and locks",
    rules: [
      "Each ball starts at the top switch. It passes one switch in each row.",
      "A switch that is not locked flips to the other side after each ball passes it.",
      "A locked switch never turns and never flips.",
      "A run is the drops from one setting of the switches. During a run, you cannot turn a switch.",
      "A ball in a different bin ends the run. This is a wrong run. The switches go back to their sides at the start of the run.",
      "A switch that no ball passes can point either way.",
    ] satisfies Rule[],
    controls: [
      'Mouse and touch: select a switch to turn it. Select "Drop ball" to drop the next ball. "Reset switches" turns the switches to the right.',
      "Keyboard: the arrow keys move between the switches. Enter or Space turns the switch with the focus.",
      "There is no undo. Restart puts each switch back to its side at the start.",
    ] satisfies Rule[],
    scoreRule: "Score: each wrong run. 0 is a perfect solve.",
  },
  // The score of a solve: the number of wrong runs. The home page and the result card show it.
  score: wrongRunCount,
  scoreWord: wrongRunWord,
  // The board shows these arrows on the switches.
  symbols: symbols.cascade,
  sides: { left: "left", right: "right" },
  // The name of the switches, for example "Cascade switches, 3 rows".
  boardLabel: (rows: number) => `Cascade switches, ${rows} rows`,
  boardHelp:
    "Use the arrow keys to move between the switches. Enter or Space turns the switch with the focus.",
  // The name of a switch, for example "Row 2, switch 1, points left" or "Row 2, switch 1, points right, locked".
  switchName: (row: number, number: number, side: string, isLocked: boolean) =>
    `${place(row, number)}, points ${side}${isLocked ? ", locked" : ""}`,
  // The list of the bins, and the name of each bin, for example "Bin 2, for ball 1, ball 1 is in it".
  binsLabel: "Bins",
  bin: (bin: number, ball: number | null, hasBall: boolean) => {
    if (ball === null) return `Bin ${bin}, no ball`;
    return `Bin ${bin}, for ball ${ball}${hasBall ? `, ball ${ball} is in it` : ""}`;
  },
  // The text of the bin of each ball, from ball 1.
  ordinals: ["1st", "2nd", "3rd", "4th"],
  // The two buttons under the board.
  drop: "Drop ball",
  reset: "Reset switches",
  // The short labels of the numbers under the stage, for example "Ball 1 of 2" and "Wrong runs 0".
  // See "src/shared/StatusRow.tsx". A screen reader reads "ball" and "wrongRuns".
  metrics: { ball: "Ball", wrongRuns: "Wrong runs" },
  ballValue: (ball: number, balls: number) => `${ball} of ${balls}`,
  ball: (ball: number, balls: number) => `Ball: ${ball} of ${balls}.`,
  wrongRuns: (count: number) => `Wrong runs: ${count}.`,
  status: {
    start: "Set the switches. Then drop ball 1.",
    // The text after a turn, for example "Row 2, switch 2 points right."
    turn: (row: number, number: number, side: string) => `${place(row, number)} points ${side}.`,
    reset: "Each switch that is not locked points right.",
    // The text after a ball in its bin, for example "Ball 1 landed in bin 2, its bin. Drop ball 2."
    landed: (ball: number, bin: number) => `Ball ${ball} landed in bin ${bin}, its bin.`,
    next: (ball: number) => `Drop ball ${ball}.`,
    solved: (count: number) => `You solved the puzzle with ${wrongRunCount(count)}.`,
    // The text after a ball in a different bin, for example
    // "Ball 2 landed in bin 3. Its bin is bin 4. The run ends. Wrong runs: 1."
    wrong: (ball: number, bin: number, target: number, count: number) =>
      `Ball ${ball} landed in bin ${bin}. Its bin is bin ${target}. The run ends. Wrong runs: ${count}.`,
    // The text after a select that does nothing. See "Notice" in "machine.ts".
    notices: {
      locked: "This switch is locked.",
      fixed: (ball: number) => `The switches are fixed until the run ends. Drop ball ${ball}.`,
    },
  },
};
