import { positionOf, toSquares } from "../../../shared/grid";
import { levelRules, type CellMark, type DiffusePuzzle, type DropId } from "./puzzle";

// The pure rules of Diffuse: read a board, spread the drops and check the marks. No React and no side effects.
//
// The index of a hexagon counts the hexagons row by row, from the top row, and from the left in each row.
// Rows, hexagons and indexes count from 0 in the code. "rules.md" counts them from 1.
// Thus "row 2, hexagon 3" in "rules.md" is row 1, column 2 in the code. On easy, its index is 1 × 5 + 2 = 7.
// "positionOf" in "src/shared/grid.ts" gives the row and the column of an index.
// An odd row in "rules.md", for example row 1, is an even row in the code, for example row 0.

// The colour of a mark, and of a hexagon after a spread.
export type Colour = "red" | "blue" | "purple";

// All colours, in a fixed order.
export const allColours: readonly Colour[] = ["red", "blue", "purple"];

// The character of a mark of each colour in the puzzle data. See "CellMark" in "puzzle.ts".
export const markLetters: Readonly<Record<Colour, CellMark>> = { red: "r", blue: "b", purple: "p" };

// One item for each hexagon, in the order of the indexes: its colour, or "null" for no colour.
export type Colours = readonly (Colour | null)[];

// The board as the game uses it. It does not change during a game.
export type Board = {
  // The number of rows, and the number of hexagons in each row.
  readonly size: number;
  // One item for each hexagon: "true" for a wall.
  readonly walls: readonly boolean[];
  // One item for each hexagon: the colour of its mark, or "null" for no mark.
  readonly marks: Colours;
  // The drops of the level, in the order of their keys.
  readonly drops: readonly DropId[];
  // The late drop, or "null" when no drop is late.
  readonly late: DropId | null;
};

// The index of the hexagon of each drop that is on the board. A drop that is not on the board has no field.
export type Placement = Readonly<Partial<Record<DropId, number>>>;

// The board of the puzzle data. "size" is the length of "cells". "drops" comes from "levelRules" of the level.
// "late" is "late" of the puzzle, or "null" when the puzzle does not have it.
// It does not check the size, the walls or the marks of the level, thus a test can use a small board.
export function readBoard(puzzle: Pick<DiffusePuzzle, "difficulty" | "cells" | "late">): Board {
  const cells = toSquares(puzzle.cells);
  return {
    size: puzzle.cells.length,
    walls: cells.map((cell) => cell === "#"),
    marks: cells.map((cell) => allColours.find((colour) => markLetters[colour] === cell) ?? null),
    drops: levelRules[puzzle.difficulty].drops,
    late: puzzle.late ?? null,
  };
}

// The colour of a drop: "red" for "red1" and "red2", and "blue" for "blue".
export function colourOf(drop: DropId): "red" | "blue" {
  return drop === "blue" ? "blue" : "red";
}

// The indexes of the hexagons next to the hexagon "index", from small to large. "size" is the size of the board.
// It includes walls. It gives 6 indexes, or fewer at the edge of the board. See "## Rules":
// - "In row r, hexagon h is next to hexagons h − 1 and h + 1 of the same row."
// - "Odd rows: hexagon h is also next to hexagons h − 1 and h of the rows above and below."
// - "Even rows: hexagon h is also next to hexagons h and h + 1 of the rows above and below."
export function neighboursOf(size: number, index: number): number[] {
  const { row, column } = positionOf(index, size);
  // An even row in the code is an odd row in "rules.md". See the comment at the top of this file.
  const first = row % 2 === 0 ? column - 1 : column;
  const around = [
    { row: row - 1, column: first },
    { row: row - 1, column: first + 1 },
    { row, column: column - 1 },
    { row, column: column + 1 },
    { row: row + 1, column: first },
    { row: row + 1, column: first + 1 },
  ];
  return around
    .filter((next) => Math.min(next.row, next.column) >= 0)
    .filter((next) => Math.max(next.row, next.column) < size)
    .map((next) => next.row * size + next.column);
}

// The colours of all hexagons after one more turn. "now" is the colours before it.
// "silent" is the hexagon of a drop that does not spread in this turn: the late drop at turn 1.
function nextColours(board: Board, now: Colours, silent: number | undefined): Colours {
  return now.map((colour, index) => {
    if (colour !== null || board.walls[index] === true) return colour;
    const around = new Set(
      neighboursOf(board.size, index)
        .filter((next) => next !== silent)
        .map((next) => now[next]),
    );
    const isRed = around.has("red");
    const isBlue = around.has("blue");
    if (isRed && isBlue) return "purple";
    if (isRed) return "red";
    return isBlue ? "blue" : null;
  });
}

// The colours of all hexagons at each turn of a spread. Item t is turn t, thus the first item is turn 0.
// The last item is the last turn of the spread: the last turn that changed a hexagon.
// Use it only when each drop of the board is in "placement". See "## Rules":
// - At turn 0, only the hexagons of the drops have a colour.
// - At each next turn, all empty hexagons take their colours at the same time, from the red and the blue hexagons
//   next to them. A hexagon next to red and blue turns purple. A purple hexagon does not spread.
// - A wall never takes a colour. A hexagon with a colour never changes its colour again.
// - The late drop has its colour from turn 0, but it spreads only from turn 2.
//   Thus at turn 1, the hexagons next to it do not take its colour. The spread does not stop at turn 1.
// - "When no turn changes a hexagon, the last turn is turn 0." The list then has only one item.
// When turn 1 changes no hexagon but turn 2 does, the list has turn 1 too, with the colours of turn 0.
export function spreadDrops(board: Board, placement: Placement): readonly Colours[] {
  const start = board.marks.map((_, index) => {
    const drop = board.drops.find((id) => placement[id] === index);
    return drop === undefined ? null : colourOf(drop);
  });
  const late = board.late === null ? undefined : placement[board.late];
  const turns: Colours[] = [start];
  let last = 0;
  for (let turn = 1; ; turn += 1) {
    const now = turns.at(-1) ?? start;
    const next = nextColours(board, now, turn === 1 ? late : undefined);
    if (next.some((colour, index) => colour !== now[index])) last = turn;
    // The late drop starts at turn 2, thus only turn 2 or a later turn can stop the spread.
    else if (turn > 1) break;
    turns.push(next);
  }
  return turns.slice(0, last + 1);
}

// One item for each hexagon: "true" when the hexagon has the colour of its mark, "false" when it has a different colour
// or no colour, and "null" when it has no mark. See "## Board": "each mark shows ✓ ... and ✗".
export function checkMarks(board: Board, colours: Colours): readonly (boolean | null)[] {
  return board.marks.map((mark, index) => (mark === null ? null : colours[index] === mark));
}

// "true" when each marked hexagon has the colour of its mark.
// See "## Rules": "When each marked hexagon has the colour of its mark, the puzzle is solved."
export function isCorrect(board: Board, colours: Colours): boolean {
  return !checkMarks(board, colours).includes(false);
}

// "true" when a red drop is late. The two red drops are then different: a swap of them gives a different placement.
export function isRedLate(board: Board): boolean {
  return board.late !== null && colourOf(board.late) === "red";
}

// "true" when the two placements are the same: each drop is on the same hexagon, or is not on the board in the two.
// See "## Rules": "A swap of two red drops that are both not late gives the same placement."
// When "red1" or "red2" is late, a swap of the red drops gives a different placement.
export function isSamePlacement(board: Board, first: Placement, second: Placement): boolean {
  if (board.drops.every((drop) => first[drop] === second[drop])) return true;
  return (
    !isRedLate(board) &&
    first.red1 === second.red2 &&
    first.red2 === second.red1 &&
    first.blue === second.blue
  );
}
