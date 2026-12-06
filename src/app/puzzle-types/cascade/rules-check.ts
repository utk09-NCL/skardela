// The pure rules of Cascade: read a board, drop a ball and check a setting. No React and no side effects.
//
// The index of a switch counts the switches row by row, from the top row, and from the left in each row.
// Rows, switches, bins and balls all count from 0 in the code. "rules.md" counts them from 1.
// Thus "row 3, switch 2" in "rules.md" is row 2, place 1, and its index is "switchIndex(2, 1)", which is 4.
// "Bin 1" in "rules.md" is bin 0, and "ball 1" is ball 0.

// The side to which a switch points. See "## Board": "Each switch points left (↙) or right (↘)."
export const sides = ["left", "right"] as const;
export type Side = (typeof sides)[number];

// The place of a switch: its row from the top and its place in the row from the left. Both count from 0.
export type SwitchPlace = { readonly row: number; readonly place: number };

// The index of the switch at "row" and "place": row × (row + 1) / 2 + place.
// Use it only for a place in the triangle: "place" is from 0 to "row".
export function switchIndex(row: number, place: number): number {
  return (row * (row + 1)) / 2 + place;
}

// The row and the place of the switch "index". It is the reverse of "switchIndex".
export function placeOf(index: number): SwitchPlace {
  let row = 0;
  while (switchIndex(row + 1, 0) <= index) row += 1;
  return { row, place: index - switchIndex(row, 0) };
}

// The switches of a triangle with "rows" rows: rows × (rows + 1) / 2.
// See "## Board": "Row 1 has 1 switch, and each row has one switch more than the row above it."
export function switchCount(rows: number): number {
  return (rows * (rows + 1)) / 2;
}

// The board as the game uses it. It does not change during a game.
export type Board = {
  // The rows of switches. There are "rows" + 1 bins.
  readonly rows: number;
  // One item for each switch, in the order of "switchIndex":
  // the side of a locked switch, or "null" for a switch that is not locked.
  readonly locks: readonly (Side | null)[];
  // One item for each ball, in the order of the drops: the bin where the ball must land.
  // Thus the length is the number of balls.
  readonly targets: readonly number[];
};

// The board of the puzzle data. "rows" is the length of "switches".
// "<" gives the lock "left", ">" gives "right" and "." gives "null". Bin k of "targets" is where "bins" has
// the character of ball k + 1, for example "1" for ball 0.
// Use it only for data with no problems from "findPuzzleProblems", or for a small board that a test makes.
// It does not check the rows, the balls or the locks of a level.
export function readBoard(switches: readonly string[], bins: string): Board {
  const locks = [...switches.join("")].map((mark) =>
    mark === "<" ? "left" : mark === ">" ? "right" : null,
  );
  // The balls drop in the order 1, 2, 3, 4. Thus the balls are "1" and each next number that "bins" has.
  const targets: number[] = [];
  for (let ball = 1; bins.includes(String(ball)); ball += 1) {
    targets.push(bins.indexOf(String(ball)));
  }
  return { rows: switches.length, locks, targets };
}

// The setting at the start, in the order of "switchIndex": each switch that is not locked points right,
// and each locked switch points to its side.
// See "## Board": "At the start, each switch that is not locked points right."
export function startSetting(board: Board): Side[] {
  return board.locks.map((lock) => lock ?? "right");
}

// The other side: "left" for "right", and "right" for "left".
export function flip(side: Side): Side {
  return side === "left" ? "right" : "left";
}

// One switch that a ball passed, and the side to which the switch pointed when the ball came to it.
export type Pass = { readonly index: number; readonly side: Side };

// The way of one ball from the switch of row 1 into a bin.
export type Drop = {
  // One item for each row, from the top: the switch that the ball passed and its side.
  readonly passes: readonly Pass[];
  // The bin where the ball landed.
  readonly bin: number;
  // The sides of all switches after the ball, in the order of "switchIndex".
  // Each switch in "passes" that is not locked has flipped to the other side. Each locked switch has its side from
  // "board", also when the sides before the ball had a different side for it. Each other switch has its side from before.
  readonly after: readonly Side[];
};

// The drop of one ball, with the switches at "sides" (one item for each switch, in the order of "switchIndex").
// See "## Rules":
// - "Each ball starts at the switch of row 1. It passes one switch in each row."
// - A switch that points left sends the ball to the same place in the row below. A switch that points right sends it
//   to the place + 1. After the last row, a ball from place p lands in bin p (left) or in bin p + 1 (right).
// - "A switch that is not locked flips to the other side after each ball passes it. A locked switch never flips."
//   A locked switch always uses its side from "board", also when "sides" has a different side for it.
// oxlint-disable-next-line eslint/no-shadow -- the contract names this parameter "sides", as the list "sides" above.
export function dropBall(board: Board, sides: readonly Side[]): Drop {
  const passes: Pass[] = [];
  // rules.md: "A locked switch never flips." Thus "after" gives each locked switch its side from "board".
  const after = sides.map((side, index) => board.locks[index] ?? side);
  let place = 0;
  for (let row = 0; row < board.rows; row += 1) {
    const index = switchIndex(row, place);
    const lock = board.locks[index] ?? null;
    const side = lock ?? sides[index] ?? "right";
    passes.push({ index, side });
    if (lock === null) after[index] = flip(side);
    if (side === "right") place += 1;
  }
  return { passes, bin: place, after };
}

// "true" when a run from "setting" lands each ball in its bin: the balls drop in order, each ball with the sides
// after the ball before it. See "## Rules": "Each setting that lands each ball in its bin is correct."
// "setting" has one item for each switch, in the order of "switchIndex".
export function isCorrect(board: Board, setting: readonly Side[]): boolean {
  let now = setting;
  for (const target of board.targets) {
    const drop = dropBall(board, now);
    if (drop.bin !== target) return false;
    now = drop.after;
  }
  return true;
}
