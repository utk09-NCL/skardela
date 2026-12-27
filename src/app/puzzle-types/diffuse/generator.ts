// The generator of Diffuse puzzles. It makes random walls, drops and marks from a seed. It keeps the first puzzle
// that passes all data checks: "findPuzzleProblems" in "puzzle.ts" and "findSolutionProblems" in "solver.ts".
// It is pure: no React, no DOM and no side effects. The worker runs it. See "src/app/generator.ts".
import { firstGoodPuzzle } from "../../../shared/generate";
import type { PuzzleBase } from "../../../shared/puzzle";
import { makeRandom, pickOne } from "../../../shared/random";
import {
  findPuzzleProblems,
  levelRules,
  type CellMark,
  type DiffusePuzzle,
  type LevelRules,
} from "./puzzle";
import { allColours, markLetters, type Board } from "./rules-check";
import { findSolutionProblems } from "./solver";
import { isMatch, markOf, spreadAll, type Mark, type Spreads } from "./spreads";

// The numbers from 0 to "count" − 1.
function numbersTo(count: number): number[] {
  return Array.from({ length: count }, (_, number) => number);
}

// ---------- The marks ----------

// Each mark that fits the end of the spread of a placement: one for each hexagon with a colour, without the drops.
function marksOf(spreads: Spreads, placement: number, size: number): Mark[] {
  return numbersTo(size * size).flatMap((index) =>
    allColours
      .map((colour) => markOf(size, index, colour))
      .filter((mark) => isMatch(spreads, placement, mark)),
  );
}

// The mark that the fewest of the placements match. "undefined" when "marks" is empty.
function bestMark(
  spreads: Spreads,
  placements: readonly number[],
  marks: readonly Mark[],
): Mark | undefined {
  let best: Mark | undefined;
  let fewest = Infinity;
  for (const mark of marks) {
    let count = 0;
    for (const placement of placements) {
      if (isMatch(spreads, placement, mark)) count += 1;
      // The best mark has fewer matches, thus this mark does not need the other placements.
      if (count === fewest) break;
    }
    if (count < fewest) {
      best = mark;
      fewest = count;
    }
  }
  return best;
}

// The number of random marks that the generator compares for each mark between the first and the last mark.
const sampleSize = 12;

// "sampleSize" random marks of a list, or all marks when the list has fewer.
function sample(marks: readonly Mark[], random: () => number): Mark[] {
  const rest = [...marks];
  return numbersTo(Math.min(sampleSize, marks.length)).flatMap(() =>
    rest.splice(Math.floor(random() * rest.length), 1),
  );
}

// Marks that only the placement "target" matches, or "null" when this random choice of marks is not good.
// "all" is the number of each placement. Each mark keeps only the placements that match it.
// The marks are good when only "target" is left.
function chooseMarks(
  spreads: Spreads,
  all: readonly number[],
  target: number,
  { size, marks: count }: LevelRules,
  random: () => number,
): Mark[] | null {
  const marks = marksOf(spreads, target, size);
  // Each puzzle needs a purple mark, and few placements match one. Thus the first mark is purple.
  const purple = marks.filter((mark) => mark.colour === "purple");
  const first = pickOne(purple, random);
  if (first === undefined) return null;
  const chosen = [first];
  let placements = all.filter((placement) => isMatch(spreads, placement, first));
  while (chosen.length < count) {
    const left = count - chosen.length;
    // Each colour needs one mark or more. When the missing colours need all the marks that are left,
    // the next mark must have a missing colour.
    const missing = allColours.filter((colour) => !chosen.some((mark) => mark.colour === colour));
    const free = marks.filter(
      (mark) => !chosen.includes(mark) && (missing.length < left || missing.includes(mark.colour)),
    );
    // Few placements are left for the last mark, thus it is the best of all marks.
    const best = bestMark(spreads, placements, left === 1 ? free : sample(free, random));
    if (best === undefined) return null;
    chosen.push(best);
    placements = placements.filter((placement) => isMatch(spreads, placement, best));
  }
  return placements.length === 1 ? chosen : null;
}

// ---------- A random puzzle ----------

// How many placements of the drops the generator tries on one set of walls. Then it makes new walls.
// About 1 placement in 20 gives a hard puzzle, and more on the other levels.
const dropTries = 200;

// The rows of the puzzle data, from the board and its marks.
function cellsOf(board: Board, marks: readonly Mark[]): string[] {
  const cells = board.walls.map((isWall): CellMark => (isWall ? "#" : "."));
  for (const { index, colour } of marks) cells[index] = markLetters[colour];
  return numbersTo(board.size).map((row) =>
    cells.slice(row * board.size, (row + 1) * board.size).join(""),
  );
}

// One random puzzle for a seed, or "null" when no try gives good marks. The same seed always gives the same result.
// See "## Puzzles" in "rules.md": it makes random walls and a random late drop. Then it tries random placements of
// the drops on these walls. It spreads all placements one time, and each try uses these spreads.
export function candidate(seed: number, base: PuzzleBase): DiffusePuzzle | null {
  const rules = levelRules[base.difficulty];
  const { size, walls, drops, hasLate } = rules;
  const random = makeRandom(seed);
  const hexagons = numbersTo(size * size);
  const wallIndexes = new Set<number>();
  while (wallIndexes.size < walls) wallIndexes.add(Math.floor(random() * hexagons.length));
  const late = hasLate ? pickOne(drops, random) : undefined;
  const board: Board = {
    size,
    walls: hexagons.map((index) => wallIndexes.has(index)),
    marks: hexagons.map(() => null),
    drops,
    late: late ?? null,
  };
  const spreads = spreadAll(board);
  const all = numbersTo(spreads.count);
  for (let attempt = 0; attempt < dropTries; attempt += 1) {
    const target = Math.floor(random() * spreads.count);
    const chosen = chooseMarks(spreads, all, target, rules, random);
    if (chosen !== null) {
      const cells = cellsOf(board, chosen);
      return { ...base, type: "diffuse", cells, ...(late === undefined ? {} : { late }) };
    }
  }
  return null;
}

// A good puzzle passes all data checks. The search needs valid data, thus it runs only when the data has no problems.
export function isGoodPuzzle(puzzle: DiffusePuzzle): boolean {
  return findPuzzleProblems(puzzle).length === 0 && findSolutionProblems(puzzle).length === 0;
}

// Almost each set of walls gives a good puzzle. Thus the search always ends long before this limit.
const maxTries = 100;

// The puzzle of an ID: the first good puzzle from the seed of the ID.
export function generate(base: PuzzleBase): DiffusePuzzle {
  return firstGoodPuzzle(base.id, maxTries, (seed) => candidate(seed, base), isGoodPuzzle);
}
