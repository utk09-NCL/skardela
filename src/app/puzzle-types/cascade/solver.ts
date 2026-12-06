import type { CascadePuzzle } from "./puzzle";
import {
  flip,
  isCorrect,
  readBoard,
  sides,
  startSetting,
  switchIndex,
  type Board,
  type Side,
} from "./rules-check";

// The search of Cascade. It finds the correct settings of a board.
// The data check and the generator use it. The browser checker plays the setting of "solve".
//
// A solution is the way of each ball: the side of each switch that it passes. Two correct settings are the same
// solution when they send each ball the same way at each switch that it passes.
// See "## Rules": "A switch that no ball passes can point either way."

// ---------- The search ----------

// The search tries the balls in order. A ball goes down one row at each step.
// A switch that is not locked gets its start side only when the first ball comes to it: the search tries "left",
// then "right". Thus two solutions of the search always send a ball a different way at a switch,
// and a switch that no ball passes has no start side. Each solution is one solution of "rules.md".
type Search = {
  readonly board: Board;
  // The start side of each switch that a ball passed, or "null" for a switch that no ball passed yet.
  readonly start: (Side | null)[];
  // The side of each switch now, after the balls before. "null" for a switch that no ball passed yet.
  readonly now: (Side | null)[];
  // It gets each solution. It gives "true" to stop the search.
  readonly onSolution: (start: readonly (Side | null)[]) => boolean;
};

// The search from "place" in "row" for the ball "ball". It gives "true" when "onSolution" stopped the search.
function step(search: Search, ball: number, row: number, place: number): boolean {
  const { board, start, now } = search;
  const target = board.targets[ball];
  if (target === undefined) return search.onSolution(start);
  // From "place" in "row", a ball can land only in the bins from "place" to "place" + the rows below it.
  if (target < place || target > place + board.rows - row) return false;
  if (row === board.rows) return step(search, ball + 1, 0, 0);

  const index = switchIndex(row, place);
  const lock = board.locks[index] ?? null;
  if (lock !== null) return step(search, ball, row + 1, place + (lock === "right" ? 1 : 0));

  const side = now[index] ?? null;
  // Each side that the switch can have now: its side, or both sides when no ball passed it yet.
  for (const next of side === null ? sides : [side]) {
    if (side === null) start[index] = next;
    now[index] = flip(next);
    const isStopped = step(search, ball, row + 1, place + (next === "right" ? 1 : 0));
    now[index] = side;
    if (side === null) start[index] = null;
    if (isStopped) return true;
  }
  return false;
}

// The search for all solutions of the board. "onSolution" gets the start side of each switch that a ball passes,
// and "null" for each other switch. It gives "true" to stop the search.
function findSolutions(board: Board, onSolution: (start: readonly (Side | null)[]) => boolean) {
  const empty = board.locks.map(() => null);
  step({ board, start: [...empty], now: [...empty], onSolution }, 0, 0, 0);
}

// One correct setting, in the order of "switchIndex", or "null" when no setting is correct.
// Each switch that no ball passes has its side in "startSetting": a switch that is not locked points right.
// Each locked switch points to its side. When the board has more than one solution, it gives one of them.
export function solve(board: Board): Side[] | null {
  const fallback = startSetting(board);
  let found: Side[] | null = null;
  findSolutions(board, (start) => {
    found = fallback.map((side, index) => start[index] ?? side);
    return true;
  });
  return found;
}

// The number of different solutions of the board: 0 when no setting is correct.
// Two correct settings that differ only at switches that no ball passes count as one solution.
export function countSolutions(board: Board): number {
  let count = 0;
  findSolutions(board, () => {
    count += 1;
    return false;
  });
  return count;
}

// The data checks that need a search. Use it only for a puzzle with no problems from "findPuzzleProblems".
// It gives one text for each problem, and an empty list for a puzzle with no problems.
// It finds these problems from "## Puzzle data" in "rules.md":
// - "A search finds no correct setting."
// - "A search finds two correct settings that send a ball a different way at a switch."
// - "The start setting is correct": each switch that is not locked points right, and each ball lands in its bin.
export function findSolutionProblems(puzzle: CascadePuzzle): string[] {
  const problems: string[] = [];
  const board = readBoard(puzzle.switches, puzzle.bins);
  // Two solutions are enough to find the problem, thus the search stops at the second solution.
  let count = 0;
  findSolutions(board, () => {
    count += 1;
    return count === 2;
  });
  if (count === 0) {
    problems.push("A search finds no correct setting. No setting lands each ball in its bin.");
  }
  if (count > 1) {
    problems.push(
      "A search finds two correct settings that send a ball a different way at a switch.",
    );
  }
  if (isCorrect(board, startSetting(board))) {
    problems.push(
      "The start setting is correct: each ball lands in its bin when each switch that is not locked points right.",
    );
  }
  return problems;
}
