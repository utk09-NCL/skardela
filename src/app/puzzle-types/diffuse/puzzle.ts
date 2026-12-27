import type { Difficulty } from "../../../shared/difficulty";
import type { PuzzleBase } from "../../../shared/puzzle";

// One character for each hexagon in "cells". See "## Puzzle data" in "rules.md".
// ".": empty, with no mark. "#": a wall. "r": a red mark. "b": a blue mark. "p": a purple mark.
export const cellMarks = [".", "#", "r", "b", "p"] as const;
export type CellMark = (typeof cellMarks)[number];

// The drops, in the order of their keys. Key 1 is the first drop of the level.
// Easy and medium have "red1" and "blue". Their texts are "Red drop" and "Blue drop".
// Hard has all three drops. Their texts are "Red drop 1", "Red drop 2" and "Blue drop".
export const dropIds = ["red1", "red2", "blue"] as const;
export type DropId = (typeof dropIds)[number];

export type DiffusePuzzle = PuzzleBase & {
  readonly type: "diffuse";
  // One string for each row of hexagons. The first string is row 1, the top row.
  // The first character of a row is hexagon 1, on the left. See "CellMark".
  readonly cells: readonly string[];
  // Only hard has it: the late drop. Easy and medium do not have this field.
  readonly late?: DropId;
};

export type LevelRules = {
  // The number of rows, and the number of hexagons in each row.
  readonly size: number;
  readonly walls: number;
  readonly marks: number;
  // The drops of the level, in the order of their keys.
  readonly drops: readonly DropId[];
  // "true" when one drop is late.
  readonly hasLate: boolean;
};

// The table in "## Board" of "rules.md".
export const levelRules: Record<Difficulty, LevelRules> = {
  easy: { size: 5, walls: 3, marks: 3, drops: ["red1", "blue"], hasLate: false },
  medium: { size: 6, walls: 4, marks: 4, drops: ["red1", "blue"], hasLate: false },
  hard: { size: 7, walls: 5, marks: 5, drops: ["red1", "red2", "blue"], hasLate: true },
};

// The data check of the puzzle, with no search. It gives one text or more for a puzzle with a problem,
// and an empty list for a puzzle with no problems. It finds these problems from "## Puzzle data" in "rules.md":
// - "cells" does not have the rows of its level, or a row does not have one character for each hexagon.
// - "cells" has a character that is not in "cellMarks".
// - "cells" does not have the walls and the marks of its level (see "levelRules").
// - "cells" does not have at least 1 red mark, 1 blue mark and 1 purple mark.
// - A hard puzzle has no "late", or "late" is not in "dropIds". An easy or a medium puzzle has "late".
// The checks that need a search are in "findSolutionProblems" in "solver.ts".
export function findPuzzleProblems(puzzle: DiffusePuzzle): string[] {
  const level = puzzle.difficulty;
  const { size, walls, marks, hasLate } = levelRules[level];
  const cells = [...puzzle.cells.join("")];
  const count = (...wanted: readonly CellMark[]) =>
    cells.filter((cell) => (wanted as readonly string[]).includes(cell)).length;
  const problems: string[] = [];

  if (puzzle.cells.length !== size) {
    problems.push(`"cells" must have ${size} rows for the level "${level}".`);
  }
  if (puzzle.cells.some((row) => row.length !== size)) {
    problems.push(`Each row of "cells" must have ${size} characters for the level "${level}".`);
  }
  if (count(...cellMarks) !== cells.length) {
    problems.push('"cells" must have only ".", "#", "r", "b" and "p".');
  }
  if (count("#") !== walls) {
    problems.push(
      `"cells" must have ${walls} walls for the level "${level}". It has ${count("#")}.`,
    );
  }
  if (count("r", "b", "p") !== marks) {
    problems.push(
      `"cells" must have ${marks} marks for the level "${level}". It has ${count("r", "b", "p")}.`,
    );
  }
  if (count("r") === 0 || count("b") === 0 || count("p") === 0) {
    problems.push('"cells" must have at least 1 red mark, 1 blue mark and 1 purple mark.');
  }
  if (hasLate && !(dropIds as readonly unknown[]).includes(puzzle.late)) {
    problems.push(`"late" must be "red1", "red2" or "blue" for the level "${level}".`);
  }
  if (!hasLate && puzzle.late !== undefined) {
    problems.push(`The level "${level}" must not have "late".`);
  }
  return problems;
}
