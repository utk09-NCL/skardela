/* oxlint-disable max-lines, max-lines-per-function -- one file holds all rule tests of this module. */
import { describe, expect, it } from "vitest";
import example from "./examples/burrow-0000.json";
import { findPuzzleProblems, levelRules, type BurrowPuzzle } from "./puzzle";
import { readBoard, stepsBetween, stepsToMole } from "./rules-check";

// The example is the rules.md example: easy, moles at row 2, column 5 and row 6, column 2.
const easy = example as BurrowPuzzle;

type Cell = readonly [row: number, column: number];

// This helper makes the rows of a square board. Rows and columns start at 0.
function makeRows(size: number, moles: readonly Cell[], rocks: readonly Cell[] = []): string[] {
  const grid = Array.from({ length: size }, () => Array.from({ length: size }, () => "."));
  for (const [row, column] of moles) grid[row]?.splice(column, 1, "M");
  for (const [row, column] of rocks) grid[row]?.splice(column, 1, "#");
  return grid.map((row) => row.join(""));
}

const mediumMoles: Cell[] = [
  [0, 0],
  [3, 3],
  [6, 6],
];
const hardMoles: Cell[] = [
  [0, 0],
  [1, 1],
  [2, 2],
  [3, 3],
];
const rockCells: Cell[] = [
  [7, 0],
  [7, 1],
  [7, 2],
  [7, 3],
  [7, 4],
  [7, 5],
  [7, 6],
  [7, 7],
];

function withBoard(difficulty: BurrowPuzzle["difficulty"], board: string[]): BurrowPuzzle {
  return { ...easy, difficulty, board };
}

const medium = withBoard("medium", makeRows(7, mediumMoles));
const hard = withBoard("hard", makeRows(8, hardMoles, rockCells.slice(0, 4)));

describe("burrow level table", () => {
  // Rule: "| Easy | 6 × 6 | 2 | 0 |", "| Medium | 7 × 7 | 3 | 0 |" and "| Hard | 8 × 8 | 4 | 4 to 8 |".
  it("has the size, moles and rocks of each level", () => {
    expect(levelRules.easy).toEqual({ size: 6, moles: 2, rocks: { min: 0, max: 0 } });
    expect(levelRules.medium).toEqual({ size: 7, moles: 3, rocks: { min: 0, max: 0 } });
    expect(levelRules.hard).toEqual({ size: 8, moles: 4, rocks: { min: 4, max: 8 } });
  });
});

describe("burrow readBoard", () => {
  // Rule: "Each row of `board` has one character for each square" and ". M #" table.
  it("reads each character as a square, row by row", () => {
    const board = readBoard(["M.#", "...", "#.M"]);
    expect(board.size).toBe(3);
    expect(board.squares).toEqual(["M", ".", "#", ".", ".", ".", "#", ".", "M"]);
  });

  // Rule: "The moles are at row 2, column 5 and at row 6, column 2."
  it("puts the example moles at the indexes 10 and 31", () => {
    const board = readBoard(easy.board);
    expect(board.size).toBe(6);
    expect(board.squares[10]).toBe("M");
    expect(board.squares[31]).toBe("M");
    expect(board.squares.filter((square) => square === "M")).toHaveLength(2);
  });
});

describe("burrow stepsBetween", () => {
  // Rule: "The steps are the rows apart plus the columns apart."
  it("adds the rows apart and the columns apart", () => {
    // Row 3, column 3 (14) to row 2, column 5 (10): 1 row and 2 columns.
    expect(stepsBetween(14, 10, 6)).toBe(3);
    // Row 3, column 3 (14) to row 6, column 2 (31): 3 rows and 1 column.
    expect(stepsBetween(14, 31, 6)).toBe(4);
  });

  // Rule: "Steps go across and up or down, never diagonally."
  it("counts a diagonal neighbour as 2 steps", () => {
    expect(stepsBetween(0, 7, 6)).toBe(2);
  });

  it("is 0 for the same square", () => {
    expect(stepsBetween(9, 9, 6)).toBe(0);
  });

  it("gives the same number in both directions", () => {
    expect(stepsBetween(3, 31, 6)).toBe(stepsBetween(31, 3, 6));
  });

  it("counts the steps from one end of a row to the other end of the next row", () => {
    // Index 5 is column 6 of row 1. Index 6 is column 1 of row 2. They are 5 columns and 1 row apart.
    expect(stepsBetween(5, 6, 6)).toBe(6);
  });
});

describe("burrow stepsToMole", () => {
  const board = readBoard(easy.board);

  // Rule: "A dig on a square with no mole shows a number: the steps from this square to the nearest mole."
  // Example step 1: row 3, column 3 shows 3.
  it("gives the steps to the nearest mole", () => {
    expect(stepsToMole(board, 14)).toBe(3);
  });

  // Example steps 5, 6 and 8.
  it("gives the numbers of the example digs", () => {
    // Row 1, column 6.
    expect(stepsToMole(board, 5)).toBe(2);
    // Row 1, column 4.
    expect(stepsToMole(board, 3)).toBe(2);
    // Row 5, column 2.
    expect(stepsToMole(board, 25)).toBe(1);
    // Row 3, column 4: 1 row and 1 column from row 2, column 5.
    expect(stepsToMole(board, 15)).toBe(2);
  });

  // Rule: "The nearest mole" - the nearer of two moles counts.
  it("uses the nearer mole when two moles are far apart", () => {
    // Row 5, column 1 (24) is 2 steps from the mole at row 6, column 2 and 7 steps from the other mole.
    expect(stepsToMole(board, 24)).toBe(2);
  });

  // Rule: "A dig on the square of a mole finds the mole." It is 0 on a mole square.
  it("is 0 on the square of a mole", () => {
    expect(stepsToMole(board, 10)).toBe(0);
    expect(stepsToMole(board, 31)).toBe(0);
  });

  // Rule: "A number is always 1 or more, because the square of a mole shows the mole."
  it("is 1 or more on each square that has no mole", () => {
    const indexes = Array.from({ length: 36 }, (_, index) => index);
    const steps = indexes.map((index) => stepsToMole(board, index));
    expect(steps.filter((count) => count === null)).toHaveLength(0);
    expect(steps.filter((count) => count === 1).length).toBeGreaterThan(0);
    // The only 0 values are the two mole squares, so all 34 other squares show 1 or more.
    expect(steps.filter((count) => count === 0)).toHaveLength(2);
  });

  // Rule: "Two moles can be on squares next to each other."
  it("is 1 next to a mole, also when two moles are next to each other", () => {
    const pair = readBoard(["MM..", "....", "....", "...."]);
    expect(stepsToMole(pair, 0)).toBe(0);
    expect(stepsToMole(pair, 1)).toBe(0);
    expect(stepsToMole(pair, 2)).toBe(1);
    expect(stepsToMole(pair, 4)).toBe(1);
  });

  // Rule: "The steps count across a rock, as across each other square."
  it("counts across a rock", () => {
    // A rock column separates the mole from the square, but the steps stay 4.
    const rocky = readBoard(["M.#..", "..#..", "..#..", "..#..", "..#.."]);
    expect(stepsToMole(rocky, 4)).toBe(4);
    expect(stepsToMole(rocky, 24)).toBe(8);
    // Same distance on a board with no rock.
    const open = readBoard(["M....", ".....", ".....", ".....", "....."]);
    expect(stepsToMole(open, 24)).toBe(stepsToMole(rocky, 24));
  });

  // Rule: "The number counts all moles, also the moles that the player found."
  it("does not depend on the moles that the player found", () => {
    // The function takes only the board, thus the same call always gives the same number.
    expect(stepsToMole(board, 14)).toBe(stepsToMole(board, 14));
    // A square next to a mole still shows 1 although that mole is the only near one.
    expect(stepsToMole(board, 9)).toBe(1);
  });

  it("gives null when the board has no mole", () => {
    expect(stepsToMole(readBoard(["...", "...", "..."]), 4)).toBeNull();
  });
});

describe("burrow findPuzzleProblems", () => {
  // Rule: "The data check refuses a puzzle when" - a good puzzle has no problem.
  it("accepts the example and a good medium and hard puzzle", () => {
    expect(findPuzzleProblems(easy)).toEqual([]);
    expect(findPuzzleProblems(medium)).toEqual([]);
    expect(findPuzzleProblems(hard)).toEqual([]);
  });

  // Rule: "Hard has fewer than 4 rocks or more than 8 rocks." - 4 and 8 rocks are good.
  it("accepts a hard puzzle with 8 rocks", () => {
    expect(findPuzzleProblems(withBoard("hard", makeRows(8, hardMoles, rockCells)))).toEqual([]);
  });

  // Rule: "`board` does not have the size of its level, or its rows have different lengths."
  it("refuses a board with too few rows", () => {
    expect(findPuzzleProblems({ ...easy, board: easy.board.slice(0, 5) }).length).toBeGreaterThan(
      0,
    );
  });

  it("refuses a board with too many rows", () => {
    expect(
      findPuzzleProblems({ ...easy, board: [...easy.board, "......"] }).length,
    ).toBeGreaterThan(0);
  });

  it("refuses a board of the size of a different level", () => {
    expect(findPuzzleProblems({ ...easy, board: medium.board }).length).toBeGreaterThan(0);
  });

  it("refuses a row that is too short", () => {
    const board = [...easy.board];
    board[0] = ".....";
    expect(findPuzzleProblems({ ...easy, board }).length).toBeGreaterThan(0);
  });

  it("refuses a row that is too long", () => {
    const board = [...easy.board];
    board[0] = ".......";
    expect(findPuzzleProblems({ ...easy, board }).length).toBeGreaterThan(0);
  });

  // Rule: "`board` has a character that is not in the table."
  it("refuses a character that is not a square", () => {
    const board = [...easy.board];
    board[0] = "..x...";
    expect(findPuzzleProblems({ ...easy, board }).length).toBeGreaterThan(0);
  });

  it("refuses a lower case mole character", () => {
    const board = [...easy.board];
    board[0] = "..m...";
    expect(findPuzzleProblems({ ...easy, board }).length).toBeGreaterThan(0);
  });

  // Rule: "The number of moles is not the number of its level."
  it("refuses too few moles", () => {
    expect(findPuzzleProblems(withBoard("easy", makeRows(6, [[0, 0]]))).length).toBeGreaterThan(0);
  });

  it("refuses too many moles", () => {
    const moles: Cell[] = [
      [0, 0],
      [1, 1],
      [2, 2],
    ];
    expect(findPuzzleProblems(withBoard("easy", makeRows(6, moles))).length).toBeGreaterThan(0);
    expect(
      findPuzzleProblems(withBoard("medium", makeRows(7, [...mediumMoles, [5, 5]]))).length,
    ).toBeGreaterThan(0);
  });

  it("refuses a hard board with 3 moles or 5 moles", () => {
    expect(
      findPuzzleProblems(
        withBoard("hard", makeRows(8, hardMoles.slice(0, 3), rockCells.slice(0, 4))),
      ).length,
    ).toBeGreaterThan(0);
    expect(
      findPuzzleProblems(
        withBoard("hard", makeRows(8, [...hardMoles, [4, 4]], rockCells.slice(0, 4))),
      ).length,
    ).toBeGreaterThan(0);
  });

  // Rule: "Easy or medium has a rock."
  it("refuses a rock on an easy board", () => {
    expect(
      findPuzzleProblems(
        withBoard(
          "easy",
          makeRows(
            6,
            [
              [1, 4],
              [5, 1],
            ],
            [[0, 0]],
          ),
        ),
      ).length,
    ).toBeGreaterThan(0);
  });

  it("refuses a rock on a medium board", () => {
    expect(
      findPuzzleProblems(withBoard("medium", makeRows(7, mediumMoles, [[1, 0]]))).length,
    ).toBeGreaterThan(0);
  });

  // Rule: "Hard has fewer than 4 rocks or more than 8 rocks."
  it("refuses a hard board with 3 rocks", () => {
    expect(
      findPuzzleProblems(withBoard("hard", makeRows(8, hardMoles, rockCells.slice(0, 3)))).length,
    ).toBeGreaterThan(0);
  });

  it("refuses a hard board with no rock", () => {
    expect(findPuzzleProblems(withBoard("hard", makeRows(8, hardMoles))).length).toBeGreaterThan(0);
  });

  it("refuses a hard board with 9 rocks", () => {
    const rocks: Cell[] = [...rockCells, [6, 0]];
    expect(
      findPuzzleProblems(withBoard("hard", makeRows(8, hardMoles, rocks))).length,
    ).toBeGreaterThan(0);
  });
});
