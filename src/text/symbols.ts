// All symbols of the app are in this file. Change a symbol here to change it everywhere.
// A symbol on a square has the text colour of the square, so it shows clearly on each square colour.
// A symbol shows a colour as a shape too, so colour is not the only signal for the player.
export const symbols = {
  burrow: {
    // A marked square shows this symbol. The player uses it to remember that no mole is there.
    mark: "×",
  },
  cascade: {
    // The arrow of a switch shows where it sends a ball: down on the left or down on the right.
    left: "↙",
    right: "↘",
  },
  "colour-binary": {
    // A circle and a square have different shapes.
    R: "●",
    B: "■",
    ".": "",
  },
  diffuse: {
    // After a spread, a mark shows if its hexagon has the colour of the mark.
    match: "✓",
    noMatch: "✗",
    // The late drop on hard spreads one turn after the other drops.
    late: "+1",
  },
  gears: {
    // After a turn, a marked gear shows if its mark is correct.
    correct: "✓",
    wrong: "✗",
    // The marked gear of hard that must turn clockwise.
    clockwise: "↻",
    // The key of a gear shows how many gears are in the tray, for example "×2".
    times: "×",
  },
  guzzle: {
    correct: "✓",
    present: "↔",
    absent: "✗",
    // An arrow on the first square of a word shows the direction to read the word.
    arrows: { across: "→", down: "↓", diagonalDown: "↘", diagonalUp: "↗" },
  },
  latics: {
    // A hit monster is green and shows this symbol too, so the colour is not the only signal.
    hit: "✓",
    // The symbol of a prism in the rules key. The board draws the prism as a triangle.
    prism: "▲",
    // A red filter, a red monster and a red laser show a circle. Blue ones show a square, as in Colour Binary.
    colours: { red: "●", blue: "■" },
  },
  // A solved level on the home page.
  progress: {
    solved: "✓",
  },
  // One square for each level in a share text: solved with no mistakes, solved with mistakes, and not solved.
  share: {
    clean: "🟩",
    mistakes: "🟨",
    unsolved: "⬜",
  },
  // The button that closes a message, for example the storage notice.
  close: "✕",
  // The link back to the home page, and the link to the next level.
  puzzlePage: {
    back: "←",
    next: "→",
  },
  // The two theme buttons. These are text symbols, not emoji, so they have the colour of the button text.
  theme: {
    light: "☀\uFE0E",
    dark: "☾",
  },
  numpuz: {
    // The four operators that a blank can take. Each key is the operator in the puzzle data.
    operators: { "+": "+", "-": "−", "×": "×", "÷": "÷" },
    // A blank that has no operator yet.
    empty: "?",
  },
  tilt: {
    // The icon of each ball colour. A ball and its hole show the same icon, so colour is not the only signal.
    // The grey ball has no icon.
    colours: { red: "▲", blue: "■", yellow: "★", grey: "" },
    // A hole with its ball shows a full circle with this mark.
    full: "✓",
    // The four arrow buttons that tilt the board.
    arrows: { up: "↑", down: "↓", left: "←", right: "→" },
    // The key hint above the board starts with this mark.
    keyboard: "⌨️",
  },
} as const;
