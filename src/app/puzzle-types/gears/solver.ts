import { levelRules, type GearsPuzzle } from "./puzzle";
import {
  emptyPlacement,
  isCorrect,
  overlapOf,
  trayNow,
  turnGears,
  type Board,
  type Placement,
} from "./rules-check";

// The search of Gears. It examines the placements that have all gears of the tray on the pegs, with no overlap.
// The data check and the generator use it. The browser checker plays the placement of "solve".
// It is a plain search with the rules of the game. The generator needs many searches, thus it also has a fast search:
// see "search.ts". "generator.test.ts" checks that the two searches agree.

// Each placement that has all gears of the tray on the pegs, with no overlap. Each placement comes one time.
// The search puts a gear of each size, or no gear, on one peg after the other. "peg" is the next peg.
function* placementsOf(
  board: Board,
  placement: Placement = emptyPlacement(board),
  peg = 0,
): Generator<Placement> {
  const tray = trayNow(board, placement);
  if (tray.length === 0) {
    yield placement;
    return;
  }
  // The gears of the tray need one peg each.
  if (tray.length > board.pegs.length - peg) return;
  for (const teeth of new Set(tray)) {
    if (overlapOf(board, placement, peg, teeth) === null) {
      yield* placementsOf(board, placement.with(peg, teeth), peg + 1);
    }
  }
  yield* placementsOf(board, placement, peg + 1);
}

// The correct placements of the board: after "Turn handle", all marks are correct.
// The search stops when it has "limit" placements. The result is an empty list when no placement is correct.
// The order of the list is not fixed. A swap of two gears with the same teeth does not give a second placement.
export function findSolutions(board: Board, limit: number): Placement[] {
  const found: Placement[] = [];
  for (const placement of placementsOf(board)) {
    if (found.length >= limit) break;
    if (isCorrect(board, turnGears(board, placement))) found.push(placement);
  }
  return found;
}

// One correct placement, or "null" when no placement is correct.
export function solve(board: Board): Placement | null {
  return findSolutions(board, 1)[0] ?? null;
}

// The number of placements that turn all marked gears, in one direction or in the other. The correct placement is one
// of them. A placement with locked gears does not count, because no gear turns.
export function countWays(board: Board): number {
  let ways = 0;
  for (const placement of placementsOf(board)) {
    if (turnGears(board, placement).marked.every((direction) => direction !== 0)) ways += 1;
  }
  return ways;
}

// The data checks that need a search. Use it only for a puzzle with no problems from "findPuzzleProblems".
// It gives one text for each problem, and an empty list for a puzzle with no problems.
// It finds these problems from "## Puzzle data" in "rules.md":
// - "A search finds no correct placement of the gears, or two or more correct placements."
// - "Too few placements turn all marked gears." See "minWays" in "levelRules".
// - "Hard: without ↻, only one placement is correct."
export function findSolutionProblems(puzzle: GearsPuzzle): string[] {
  const { hasClockwise, minWays } = levelRules[puzzle.difficulty];
  // Two placements are enough to find the problem, thus the search stops at the second one.
  const solutions = findSolutions(puzzle, 2).length;
  const ways = countWays(puzzle);
  const problems: string[] = [];
  if (solutions === 0) problems.push("A search finds no correct placement of the gears.");
  if (solutions > 1) {
    problems.push("A search finds two or more correct placements of the gears.");
  }
  if (ways < minWays) {
    problems.push(
      `${minWays} placements or more must turn all marked gears. Only ${ways} of them do it.`,
    );
  }
  if (hasClockwise && findSolutions(withoutClockwise(puzzle), 2).length < 2) {
    problems.push('Without "clockwise", two placements or more must be correct.');
  }
  return problems;
}

// The same board, but no marked gear must turn clockwise.
function withoutClockwise(board: Board): Board {
  return { ...board, marked: board.marked.map((gear) => ({ ...gear, clockwise: false })) };
}
