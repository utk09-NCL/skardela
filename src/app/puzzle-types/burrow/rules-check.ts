import { positionOf, toSquares } from "../../../shared/grid";
import type { Square } from "./puzzle";

// The pure rules of Burrow: read a board and count the steps to the nearest mole. No React and no side effects.
//
// The index of a square is row × size + column. Row 0 is the top row and column 0 is the left column.
// Thus "row 3, column 2" in "rules.md" is the index (3 - 1) × size + (2 - 1).

// The board as the game uses it. It does not change during a game.
export type Board = {
  // The number of squares in one row and in one column.
  readonly size: number;
  // One item for each square, row by row. See "Square" in "puzzle.ts".
  readonly squares: readonly Square[];
};

// The board of the puzzle rows. "size" is the number of rows.
// Use it only for rows that have no problems from "findPuzzleProblems", or for a square board that a test makes.
// It does not check the size, the moles or the rocks of a level.
export function readBoard(rows: readonly string[]): Board {
  return { size: rows.length, squares: toSquares<Square>(rows) };
}

// The steps between the squares "from" and "to" on a board with "size" squares in each row:
// the rows apart plus the columns apart. It is 0 when "from" and "to" are the same square.
// See "## Rules": "Steps go across and up or down, never diagonally. The steps are the rows apart plus the columns apart."
// A rock does not change the steps: "The steps count across a rock, as across each other square."
export function stepsBetween(from: number, to: number, size: number): number {
  const a = positionOf(from, size);
  const b = positionOf(to, size);
  return Math.abs(a.row - b.row) + Math.abs(a.column - b.column);
}

// The steps from the square "index" to the nearest mole: the number that a dig on the square shows.
// It counts all moles of the board, also the moles that the player found. Thus it never changes during a game.
// See "## Rules": "The number counts all moles, also the moles that the player found."
// It is 0 when the square has a mole, and "null" when the board has no mole.
export function stepsToMole(board: Board, index: number): number | null {
  const steps = board.squares.flatMap((square, other) =>
    square === "M" ? [stepsBetween(index, other, board.size)] : [],
  );
  return steps.length === 0 ? null : Math.min(...steps);
}
