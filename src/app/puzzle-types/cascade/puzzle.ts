import type { Difficulty } from "../../../shared/difficulty";
import type { PuzzleBase } from "../../../shared/puzzle";

// One character for each switch in "switches". See "## Puzzle data" in "rules.md".
// ".": a switch that is not locked. "<": a locked switch that points left. ">": a locked switch that points right.
export const switchMarks = [".", "<", ">"] as const;
export type SwitchMark = (typeof switchMarks)[number];

// One character for each bin in "bins". See "## Puzzle data" in "rules.md".
// ".": no ball must land in this bin. "1" to "4": the ball that must land in this bin.
export const binMarks = [".", "1", "2", "3", "4"] as const;
export type BinMark = (typeof binMarks)[number];

export type CascadePuzzle = PuzzleBase & {
  readonly type: "cascade";
  // One string for each row of switches. The first string is row 1, the top row, with 1 character.
  // Row r has r characters. The first character of a row is switch 1, on the left. See "SwitchMark".
  readonly switches: readonly string[];
  // One character for each bin. The first character is bin 1, on the left. See "BinMark".
  readonly bins: string;
};

// The smallest and the largest number. Both numbers are in the range.
export type Range = { readonly min: number; readonly max: number };

export type LevelRules = {
  // The rows of switches. The last row has this number of switches, and there is one bin more.
  readonly rows: number;
  // The balls. Each ball has its own bin.
  readonly balls: number;
  // The locked switches.
  readonly locks: Range;
};

// The table in "## Board" of "rules.md".
export const levelRules: Record<Difficulty, LevelRules> = {
  easy: { rows: 3, balls: 2, locks: { min: 1, max: 2 } },
  medium: { rows: 4, balls: 3, locks: { min: 1, max: 2 } },
  hard: { rows: 5, balls: 4, locks: { min: 1, max: 2 } },
};

// The data check of the puzzle, with no search. It gives one text for each problem,
// and an empty list for a puzzle with no problems. It finds these problems from "## Puzzle data" in "rules.md":
// - "switches" does not have the rows of its level (see "levelRules"), or row r does not have r characters.
// - "switches" has a character that is not in "switchMarks".
// - The puzzle does not have 1 or 2 locked switches.
// - "bins" does not have one character more than the rows of its level, or it has a character that is not in "binMarks".
// - The ball numbers in "bins" are not 1 to the balls of the level, with each number one time.
// The checks that need a search are in "findSolutionProblems" in "solver.ts".
export function findPuzzleProblems(puzzle: CascadePuzzle): string[] {
  const problems: string[] = [];
  const level = puzzle.difficulty;
  const { rows, balls, locks } = levelRules[level];
  const marks = [...puzzle.switches.join("")];

  if (puzzle.switches.length !== rows) {
    problems.push(`"switches" must have ${rows} rows for the level "${level}".`);
  }
  if (puzzle.switches.some((row, index) => row.length !== index + 1)) {
    problems.push(
      '"switches" must have 1 character in row 1, and one character more in each next row.',
    );
  }
  if (marks.some((mark) => !(switchMarks as readonly string[]).includes(mark))) {
    problems.push('"switches" must have only ".", "<" and ">".');
  }
  const locked = marks.filter((mark) => mark === "<" || mark === ">").length;
  if (locked < locks.min || locked > locks.max) {
    problems.push(
      `"switches" must have ${locks.min} to ${locks.max} locked switches for the level "${level}". It has ${locked}.`,
    );
  }
  if (puzzle.bins.length !== rows + 1) {
    problems.push(`"bins" must have ${rows + 1} characters for the level "${level}".`);
  }
  if ([...puzzle.bins].some((mark) => !(binMarks as readonly string[]).includes(mark))) {
    problems.push('"bins" must have only ".", "1", "2", "3" and "4".');
  }
  // Each ball from 1 to the balls of the level must be in "bins" one time, and no other ball.
  const shown = [...puzzle.bins].filter((mark) => mark !== ".").toSorted();
  const expected = Array.from({ length: balls }, (_, ball) => String(ball + 1));
  if (shown.join(",") !== expected.join(",")) {
    problems.push(
      `"bins" must have each ball from 1 to ${balls} one time for the level "${level}".`,
    );
  }

  return problems;
}
