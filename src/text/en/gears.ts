// The text of the Gears puzzle type.
import type { KeyItem, Rule } from "../../shared/RuleList";
import { symbols } from "../symbols";

// The symbols come from "src/text/symbols.ts", so the text and the board show the same symbols.
const { clockwise, times } = symbols.gears;

// "wrong turn", "wrong turns". The wrong turns are the score of Gears.
const wrongTurnWord = (count: number) => (count === 1 ? "wrong turn" : "wrong turns");

// "1 wrong turn", "2 wrong turns".
const wrongTurnCount = (count: number) => `${count} ${wrongTurnWord(count)}`;

// "8-tooth gear", "12-tooth gear".
const gearName = (teeth: number) => `${teeth}-tooth gear`;

// "Correct marks: 1 of 2."
const correctMarks = (correct: number, marks: number) => `Correct marks: ${correct} of ${marks}.`;

const wrongTurns = (count: number) => `Wrong turns: ${count}.`;

// A list in a sentence, for example "the handle gear, marked gear 2 and the 12-tooth gear on peg D".
const list = new Intl.ListFormat("en-GB");

export const gears = {
  name: "Gears",
  summary: "Put the gears on the pegs, then turn the handle. Each mark must end at the top.",
  // The three short rules show at all times. The rules key shows a mark, the ↻ and an empty peg.
  // The other rules are under "More rules".
  rules: [
    'Put all gears of the tray on the pegs. Some pegs stay empty. Then select "Turn handle".',
    "The handle gear turns one full turn clockwise. Two gears that touch turn in opposite directions.",
    "Each mark must end at the top. Make the fewest wrong turns.",
  ] satisfies Rule[],
  rulesKey: [
    { text: "mark at the top", sample: { fill: "gear", symbol: "", hour: 12 } },
    { text: "mark not at the top", sample: { fill: "gear", symbol: "", hour: 8 } },
    { text: "must turn clockwise", sample: { fill: "badge", symbol: clockwise } },
    { text: "an empty peg", sample: { fill: "peg", symbol: "A" } },
  ] satisfies KeyItem[],
  moreRules: {
    label: "More rules: teeth, locked gears and the clockwise gear",
    rules: [
      "A gear turns (teeth of the handle gear ÷ its own teeth) times. The gears between the two do not change this number.",
      "For example, the handle gear has 12 teeth. Then a gear with 8 teeth turns 1½ times, and a gear with 16 teeth turns ¾ of a turn.",
      "A gear cannot go on a peg where it overlaps a different gear. It can go on a peg where it touches no gear.",
      "A gear turns only when a path of gears that touch goes from it to the handle gear.",
      "When the gears tell one gear to turn in both directions, the gears are locked, and no gear turns. This is a wrong turn.",
      `Hard: the gear with ${clockwise} must turn clockwise.`,
      "Only one placement of the gears is correct.",
    ] satisfies Rule[],
    controls: [
      "Mouse and touch: select a peg, then select the key of a gear. The same key again takes the gear off the peg. A different key replaces the gear.",
      "Keyboard: the arrow keys move between the gears and the pegs. 1, 2 and 3 put a gear on the peg with the focus, in the order of the gear keys.",
      '"Undo" takes back the last change of a gear. Restart puts all gears back in the tray.',
    ] satisfies Rule[],
    scoreRule: "Score: each wrong turn. 0 is a perfect solve.",
  },
  // The score of a solve: the number of wrong turns. The home page and the result card show it.
  score: wrongTurnCount,
  scoreWord: wrongTurnWord,
  symbols: symbols.gears,
  boardLabel: "Gears board",
  boardHelp:
    "Use the arrow keys to move between the gears and the pegs. 1, 2 and 3 put a gear on the peg with the focus.",
  // The letters of the pegs, from the first peg. Hard has the most pegs: 9.
  pegLetters: ["A", "B", "C", "D", "E", "F", "G", "H", "I"],
  // The names of the items for a screen reader. A name has one part or more, for example
  // "Marked gear 2, 16 teeth, must turn clockwise, turned anticlockwise, mark at 12 o'clock, not correct".
  itemName: (parts: readonly string[]) => parts.join(", "),
  parts: {
    handle: "Handle gear",
    marked: (number: number) => `Marked gear ${number}`,
    peg: (letter: string) => `Peg ${letter}`,
    teeth: (teeth: number) => `${teeth} teeth`,
    gear: gearName,
    empty: "empty",
    mustTurnClockwise: "must turn clockwise",
    turnedClockwise: "turned clockwise",
    turnedAnticlockwise: "turned anticlockwise",
    didNotTurn: "did not turn",
    mark: (hour: number) => `mark at ${hour} o'clock`,
    correct: "correct",
    notCorrect: "not correct",
  },
  // The keys of the gears, for example "8" and "×2". A screen reader reads "8-tooth gear, 2 in the tray".
  keysLabel: "Gears in the tray",
  keyCount: (count: number) => `${times}${count}`,
  keyName: (teeth: number, count: number) => `${gearName(teeth)}, ${count} in the tray`,
  undo: "Undo",
  turn: "Turn handle",
  // The short labels of the numbers under the stage, for example "Correct marks 1 of 2" and "Wrong turns 1".
  // See "src/shared/StatusRow.tsx". A screen reader reads "correctMarks" and "wrongTurns".
  metrics: { correctMarks: "Correct marks", wrongTurns: "Wrong turns" },
  correctValue: (correct: number, marks: number) => `${correct} of ${marks}`,
  correctMarks,
  wrongTurns,
  status: {
    start: "Select an empty peg. Then select a gear.",
    // The names of the gears in a status text.
    items: {
      handle: "the handle gear",
      marked: (number: number) => `marked gear ${number}`,
      peg: (teeth: number, letter: string) => `the ${gearName(teeth)} on peg ${letter}`,
    },
    // The text after a change of a gear. "touches" has the names of the gears that the gear touches.
    onPeg: (teeth: number, letter: string, touches: readonly string[]) =>
      `The ${gearName(teeth)} is on peg ${letter}. It touches ${touches.length === 0 ? "no gear" : list.format(touches)}.`,
    inTray: (teeth: number) => `The ${gearName(teeth)} is in the tray again.`,
    // The text after a turn, for example "The gears turned. Correct marks: 1 of 2. Wrong turns: 1."
    turned: "The gears turned.",
    locked: "The gears are locked, thus no gear turned.",
    wrong: (correct: number, marks: number, count: number) =>
      `${correctMarks(correct, marks)} ${wrongTurns(count)}`,
    solved: (marks: number, count: number) =>
      `All ${marks} marks are correct. You solved the puzzle with ${wrongTurnCount(count)}.`,
    // The text after an event that did nothing. See "Notice" in "machine.ts".
    notices: {
      noPeg: "Select a peg first.",
      notInTray: (teeth: number) =>
        `No ${gearName(teeth)} is in the tray. Take one off the board first.`,
      overlap: (teeth: number, letter: string, item: string) =>
        `The ${gearName(teeth)} does not fit on peg ${letter}. It overlaps ${item}.`,
      noChange: "There is no change to undo.",
      trayNotEmpty: (count: number) =>
        `Put all gears on the board first. ${count} ${count === 1 ? "gear is" : "gears are"} in the tray.`,
      same: "Change a gear before the next turn.",
    },
  },
};
