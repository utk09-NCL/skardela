import type { DiffusePuzzle } from "./puzzle";
import { readBoard, type Board, type Placement } from "./rules-check";
import { isMatch, markOf, placementAt, spreadAll } from "./spreads";

// The search of Diffuse. It finds the correct placements of the drops.
// The data check and the generator use it. The browser checker plays the placement of "solve".
// It looks at the spread of each placement. "spreads.ts" makes this fast.
//
// A correct placement has each drop on its own hexagon, with no wall and no mark. Its spread gives each marked hexagon
// the colour of its mark. Two red drops that are both not late give one placement, not two. See "isSamePlacement".

// The correct placements of the board. The search stops when it has "limit" placements.
// The result is an empty list when no placement is correct. The order of the list is not fixed.
// When the two red drops are both not late, "red1" has the smaller index in each placement of the list.
export function findSolutions(board: Board, limit: number): Placement[] {
  const spreads = spreadAll(board);
  const marks = board.marks.flatMap((colour, index) =>
    colour === null ? [] : [markOf(board.size, index, colour)],
  );
  const found: Placement[] = [];
  for (let number = 0; number < spreads.count && found.length < limit; number += 1) {
    if (marks.every((mark) => isMatch(spreads, number, mark))) {
      found.push(placementAt(spreads, number));
    }
  }
  return found;
}

// One correct placement, or "null" when no placement is correct.
export function solve(board: Board): Placement | null {
  return findSolutions(board, 1)[0] ?? null;
}

// The data checks that need a search. Use it only for a puzzle with no problems from "findPuzzleProblems".
// It gives one text for each problem, and an empty list for a puzzle with no problems.
// It finds these problems from "## Puzzle data" in "rules.md":
// - "A search finds no correct placement of the drops."
// - "A search finds two or more correct placements of the drops."
export function findSolutionProblems(puzzle: DiffusePuzzle): string[] {
  // Two placements are enough to find the problem, thus the search stops at the second one.
  const { length } = findSolutions(readBoard(puzzle), 2);
  if (length === 0) return ["A search finds no correct placement of the drops."];
  if (length > 1) return ["A search finds two or more correct placements of the drops."];
  return [];
}
