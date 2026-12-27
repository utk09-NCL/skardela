// The generator of Gears puzzles. It makes the correct placement first, and then the other pegs. See "## Puzzles"
// in "rules.md". It keeps the first puzzle that passes all data checks: "findPuzzleProblems" in "puzzle.ts" and
// "findSolutionProblems" in "solver.ts".
// It is pure: no React, no DOM and no side effects. The worker runs it. See "src/app/generator.ts".
import { firstGoodPuzzle } from "../../../shared/generate";
import type { PuzzleBase } from "../../../shared/puzzle";
import { makeRandom } from "../../../shared/random";
import { isGoodPeg, largestRadius, placesBeside } from "./places";
import {
  compareByPlace,
  findPuzzleProblems,
  levelRules,
  radiusOf,
  squaredDistance,
  type Gear,
  type GearsPuzzle,
  type LevelRules,
  type Point,
  type Teeth,
} from "./puzzle";
import { traySizes, type Board } from "./rules-check";
import { countPlacements, type Counts } from "./search";
import { findSolutionProblems } from "./solver";
import { makeTrains } from "./train";

// ---------- The other pegs ----------

// The items of a list in a random order.
function shuffled<Item>(items: readonly Item[], random: () => number): Item[] {
  const rest = [...items];
  return items.flatMap(() => rest.splice(Math.floor(random() * rest.length), 1));
}

// The fixed gears, and a gear of each size of the tray on each peg.
function allGears({ handle, marked, pegs }: Board, sizes: readonly Teeth[]): Gear[] {
  return [
    handle,
    ...marked,
    ...pegs.flatMap(({ x, y }) => sizes.map((teeth) => ({ x, y, teeth }))),
  ];
}

// The board with one more peg, and what the peg adds to the counts of the board.
type NextBoard = { readonly board: Board; readonly added: Counts };

// The board with a peg on this place, or "null" when the peg gives a second correct placement.
function withPeg(board: Board, peg: Point): NextBoard | null {
  // The new peg goes first, because the search then counts only the placements that use it.
  const next = { ...board, pegs: [peg, ...board.pegs] };
  const added = countPlacements(next, true);
  return added.correct === 0 ? { board: next, added } : null;
}

// The boards with one more peg that gives a new placement that turns all marked gears, in a random order.
// Almost always, a gear on such a peg touches a marked gear and one more gear. Thus the generator tries only
// these places.
function withUsefulPegs(board: Board, size: number, random: () => number): NextBoard[] {
  const sizes = traySizes(board);
  const gears = allGears(board, sizes);
  const places = sizes.flatMap((teeth) => {
    // The square of the distance at which each gear touches a gear with "teeth".
    const targets = gears.map(({ x, y, teeth: other }) => {
      const reach = radiusOf(teeth) + radiusOf(other);
      return { x, y, square: reach * reach };
    });
    const touchesTwo = (place: Point) =>
      targets.filter((target) => squaredDistance(place, target) === target.square).length > 1;
    return board.marked
      .flatMap((gear) => placesBeside(gear, teeth, largestRadius(sizes), size))
      .filter((place) => touchesTwo(place) && isGoodPeg(place, board, sizes));
  });
  return shuffled(places, random)
    .flatMap((place) => withPeg(board, place) ?? [])
    .filter(({ added }) => added.ways > 0);
}

// The board with one more peg on a random place where a gear of the tray touches a gear.
// It is "null" when no place is good, or when each good place gives a second correct placement.
function withRandomPeg(board: Board, size: number, random: () => number): NextBoard | null {
  const sizes = traySizes(board);
  const places = allGears(board, sizes).flatMap((gear) =>
    sizes.flatMap((teeth) => placesBeside(gear, teeth, largestRadius(sizes), size)),
  );
  for (const place of shuffled(places, random)) {
    const next = isGoodPeg(place, board, sizes) ? withPeg(board, place) : null;
    if (next !== null) return next;
  }
  return null;
}

// The board with all pegs of its level, or "null" when the pegs do not give a good puzzle.
// It prefers a peg that gives a new placement that turns all marked gears. On hard, it prefers a peg that gives
// a placement that only ↻ makes wrong.
function addPegs(start: Board, rules: LevelRules, random: () => number): Board | null {
  let board = start;
  while (board.pegs.length < rules.pegs) {
    const useful = withUsefulPegs(board, rules.size, random);
    // Most boards with no useful first peg do not get enough placements. Thus the generator stops early.
    if (board === start && useful.length === 0) return null;
    const next =
      useful.find(({ added }) => added.correctWithoutSign > 0) ??
      useful[0] ??
      withRandomPeg(board, rules.size, random);
    if (next === null) return null;
    ({ board } = next);
  }
  const { ways, correct, correctWithoutSign } = countPlacements(board);
  const isGood =
    ways >= rules.minWays && correct === 1 && (!rules.hasClockwise || correctWithoutSign > 1);
  return isGood ? { ...board, pegs: board.pegs.toSorted(compareByPlace) } : null;
}

// ---------- The puzzle ----------

// One random puzzle for a seed, or "null" when its random choices give no puzzle.
// The same seed always gives the same result.
function candidate(seed: number, base: PuzzleBase): GearsPuzzle | null {
  const rules = levelRules[base.difficulty];
  const random = makeRandom(seed);
  for (const train of makeTrains(rules, random)) {
    const board = addPegs(train, rules, random);
    if (board !== null) return { ...base, type: "gears", ...board };
  }
  return null;
}

// A good puzzle passes all data checks. The search needs valid data, thus it runs only when the data has no problems.
function isGoodPuzzle(puzzle: GearsPuzzle): boolean {
  return findPuzzleProblems(puzzle).length === 0 && findSolutionProblems(puzzle).length === 0;
}

// About 1 seed in 800 gives a hard puzzle, and more on the other levels. Thus the search always ends long before
// this limit.
const maxTries = 200_000;

// The puzzle of an ID: the first good puzzle from the seed of the ID.
export function generate(base: PuzzleBase): GearsPuzzle {
  return firstGoodPuzzle(base.id, maxTries, (seed) => candidate(seed, base), isGoodPuzzle);
}
