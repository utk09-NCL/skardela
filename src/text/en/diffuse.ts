// The text of the Diffuse puzzle type.
import type { KeyItem, Rule } from "../../shared/RuleList";
import { symbols } from "../symbols";

// The badge of the late drop comes from "src/text/symbols.ts", so the text and the board show the same badge.
// The symbols of the colours are drawings: see ".colourSymbol" in "src/shared/Board.module.css".
const { late } = symbols.diffuse;

// "wrong spread", "wrong spreads". The wrong spreads are the score of Diffuse.
const wrongSpreadWord = (count: number) => (count === 1 ? "wrong spread" : "wrong spreads");

// "1 wrong spread", "2 wrong spreads".
const wrongSpreadCount = (count: number) => `${count} ${wrongSpreadWord(count)}`;

// The same text with a capital letter at the start.
const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

export const diffuse = {
  name: "Diffuse",
  summary: "Put the drops on the board and spread them. Each mark must end in its colour.",
  // The three short rules show at all times. The rules key shows the marks, a drop and a wall.
  // The other rules are under "More rules".
  rules: [
    'Put each drop on an empty hexagon. Then select "Spread".',
    "Each turn, red and blue go to the empty hexagons next to them. Where red and blue meet, the hexagon turns purple.",
    "Each marked hexagon must end in the colour of its mark. Make the fewest wrong spreads.",
  ] satisfies Rule[],
  rulesKey: [
    { text: "must end red", sample: { fill: "mark", symbol: "", colour: "red" } },
    { text: "must end blue", sample: { fill: "mark", symbol: "", colour: "blue" } },
    { text: "must end purple", sample: { fill: "mark", symbol: "", colour: "purple" } },
    { text: "a drop", sample: { fill: "drop", symbol: "", colour: "red" } },
    { text: "a wall", sample: { fill: "wall", symbol: "" } },
  ] satisfies KeyItem[],
  moreRules: {
    label: "More rules: purple, walls and the late drop",
    rules: [
      "Purple does not spread. A hexagon with a colour never changes its colour again.",
      "Colour does not go through a wall.",
      "A drop cannot go on a wall or on a mark. A hexagon holds one drop.",
      "A hexagon with no mark can end in any colour, or with no colour.",
      `Hard: the drop with ${late} is late. It has its colour from the start, but it spreads only from turn 2.`,
      "Only one placement of the drops is correct.",
    ] satisfies Rule[],
    controls: [
      "Mouse and touch: select a hexagon, then select the key of a drop. The same key on the same hexagon takes the drop off the board.",
      "Keyboard: the arrow keys move between the hexagons. 1, 2 and 3 put a drop on the hexagon with the focus, in the order of the drop keys.",
      '"Undo" takes back the last change of a drop. Restart takes all drops off the board.',
    ] satisfies Rule[],
    scoreRule: "Score: each wrong spread. 0 is a perfect solve.",
  },
  // The score of a solve: the number of wrong spreads. The home page and the result card show it.
  score: wrongSpreadCount,
  scoreWord: wrongSpreadWord,
  symbols: symbols.diffuse,
  // The name of the board, for example "Diffuse board, 5 by 5".
  boardLabel: (size: number) => `Diffuse board, ${size} by ${size}`,
  boardHelp:
    "Use the arrow keys to move between the hexagons. 1, 2 and 3 put a drop on the hexagon with the focus.",
  // The names of the drops. "name" is for a hexagon and a key, and "inText" is for a status text.
  // "red" is the only red drop of easy and medium. "red1" and "red2" are the red drops of hard.
  drops: {
    red: { name: "red drop", inText: "the red drop" },
    red1: { name: "red drop 1", inText: "red drop 1" },
    red2: { name: "red drop 2", inText: "red drop 2" },
    blue: { name: "blue drop", inText: "the blue drop" },
  },
  // The name of a hexagon, for example "Row 2, hexagon 3, mark: purple, blue, does not match".
  // Each part is one of "parts" below, a colour or the name of a drop.
  hexagon: (row: number, number: number, parts: readonly string[]) =>
    [`Row ${row}`, `hexagon ${number}`, ...parts].join(", "),
  parts: {
    wall: "wall",
    empty: "empty",
    noColour: "no colour",
    late: "late",
    match: "matches",
    noMatch: "does not match",
    mark: (colour: string) => `mark: ${colour}`,
  },
  colours: { red: "red", blue: "blue", purple: "purple" },
  // The keys of the drops, for example "Red drop". A screen reader reads "Red drop 1, late" for the late drop.
  keysLabel: "Drops",
  dropKey: (name: string) => capital(name),
  undo: "Undo",
  spread: "Spread",
  // The short labels of the numbers under the stage, for example "Turn 3" and "Wrong spreads 1".
  // See "src/shared/StatusRow.tsx". A screen reader reads "turn" and "wrongSpreads".
  metrics: { turn: "Turn", wrongSpreads: "Wrong spreads" },
  turn: (turn: number) => `Turn: ${turn}.`,
  wrongSpreads: (count: number) => `Wrong spreads: ${count}.`,
  // "drop" is "inText" of a drop.
  status: {
    start: "Select a hexagon. Then select a drop.",
    // The text after a change of a drop, for example "The red drop is on row 2, hexagon 3."
    onBoard: (drop: string, row: number, number: number) =>
      `${capital(drop)} is on row ${row}, hexagon ${number}.`,
    offBoard: (drop: string) => `${capital(drop)} is off the board.`,
    // The text after a spread, for example "The spread stopped at turn 5. 2 of 3 marks match. Wrong spreads: 1."
    stopped: (turn: number) => `The spread stopped at turn ${turn}.`,
    wrong: (matches: number, marks: number, count: number) =>
      `${matches} of ${marks} marks match. Wrong spreads: ${count}.`,
    solved: (marks: number, count: number) =>
      `All ${marks} marks match. You solved the puzzle with ${wrongSpreadCount(count)}.`,
    // The text after an event that did nothing. See "Notice" in "machine.ts".
    notices: {
      noHexagon: "Select a hexagon first.",
      wall: "A drop cannot go on a wall.",
      mark: "A drop cannot go on a mark.",
      taken: (drop: string) => `This hexagon has ${drop}.`,
      noChange: "There is no change to undo.",
      missing: (drop: string) => `Put ${drop} on the board first.`,
      same: "Change a drop before the next spread.",
    },
  },
};
