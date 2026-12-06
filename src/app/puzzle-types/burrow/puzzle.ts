import type { Difficulty } from "../../../shared/difficulty";
import type { PuzzleBase } from "../../../shared/puzzle";

// One character for each square of the puzzle data. See "## Puzzle data" in "rules.md".
// ".": a square with no mole. "M": a mole. "#": a rock.
export const squares = [".", "M", "#"] as const;
export type Square = (typeof squares)[number];

export type BurrowPuzzle = PuzzleBase & {
  readonly type: "burrow";
  // Each row has one character for each square. See "Square".
  // The first string is the top row (row 1 in "rules.md"). The first character of a row is column 1.
  readonly board: readonly string[];
};

// The smallest and the largest number. Both numbers are in the range.
export type Range = { readonly min: number; readonly max: number };

export type LevelRules = {
  // The number of squares in one row and in one column.
  readonly size: number;
  // The number of moles on a board of this level.
  readonly moles: number;
  // The number of rocks on a board of this level. Easy and medium have no rock.
  readonly rocks: Range;
};

// The table in "## Board" of "rules.md".
export const levelRules: Record<Difficulty, LevelRules> = {
  easy: { size: 6, moles: 2, rocks: { min: 0, max: 0 } },
  medium: { size: 7, moles: 3, rocks: { min: 0, max: 0 } },
  hard: { size: 8, moles: 4, rocks: { min: 4, max: 8 } },
};

// The data check of a puzzle. It gives one text for each problem, and an empty list for a puzzle with no problems.
// It finds these problems from "## Puzzle data" in "rules.md":
// - "board" does not have the size of its level (see "levelRules"), or its rows have different lengths.
// - "board" has a character that is not in "squares".
// - The number of moles is not the number of its level.
// - Easy or medium has a rock.
// - Hard has fewer than 4 rocks or more than 8 rocks.
export function findPuzzleProblems(puzzle: BurrowPuzzle): string[] {
  const level = levelRules[puzzle.difficulty] as LevelRules | undefined;
  if (level === undefined) {
    return [`"difficulty" must be one of: ${Object.keys(levelRules).join(", ")}.`];
  }
  if (!Array.isArray(puzzle.board) || puzzle.board.some((row) => typeof row !== "string")) {
    return ['"board" must be a list of rows. Each row is a string.'];
  }
  // "Array.from" keeps a character outside the basic plane as one item, so the check counts it as one square.
  const rows = puzzle.board.map((row: string) => Array.from(row));
  return [
    ...findSizeProblems(rows, puzzle.difficulty),
    ...findCharacterProblems(rows.flat()),
    ...findCountProblems(rows.flat(), puzzle.difficulty),
  ];
}

// "true" when the character is in the table of "## Puzzle data".
function isSquare(character: string): character is Square {
  return (squares as readonly string[]).includes(character);
}

// The size of the board and the length of each row.
function findSizeProblems(rows: readonly (readonly string[])[], difficulty: Difficulty): string[] {
  const { size } = levelRules[difficulty];
  const problems: string[] = [];
  if (rows.length !== size) {
    problems.push(`"board" must have ${size} rows for the level "${difficulty}".`);
  }
  if (new Set(rows.map((row) => row.length)).size > 1) {
    problems.push('All rows of "board" must have the same length.');
  }
  if (rows.some((row) => row.length !== size)) {
    problems.push(`Each row of "board" must have ${size} squares for the level "${difficulty}".`);
  }
  return problems;
}

// Each character must be in the table of "## Puzzle data".
function findCharacterProblems(cells: readonly string[]): string[] {
  const unknown = [...new Set(cells.filter((cell) => !isSquare(cell)))];
  if (unknown.length === 0) return [];
  return [
    `"board" can only have these characters: ${squares.join(" ")}. It also has: ${unknown.join(" ")}.`,
  ];
}

// The moles and the rocks of the level.
function findCountProblems(cells: readonly string[], difficulty: Difficulty): string[] {
  const level = levelRules[difficulty];
  const count = (square: Square) => cells.filter((cell) => cell === square).length;
  const problems: string[] = [];
  const moles = count("M");
  if (moles !== level.moles) {
    problems.push(
      `The level "${difficulty}" must have ${level.moles} moles "M". The board has ${moles}.`,
    );
  }
  const rocks = count("#");
  if (level.rocks.max === 0 && rocks > 0) {
    problems.push(`The level "${difficulty}" must not have a rock "#". The board has ${rocks}.`);
  } else if (rocks < level.rocks.min || rocks > level.rocks.max) {
    problems.push(
      `The level "${difficulty}" must have ${level.rocks.min} to ${level.rocks.max} rocks "#". The board has ${rocks}.`,
    );
  }
  return problems;
}
