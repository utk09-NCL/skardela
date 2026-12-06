// The generator of Burrow puzzles. It makes random boards from a seed and keeps the first board that passes
// the data check "findPuzzleProblems" in "puzzle.ts". See "## Puzzles" in "rules.md".
// The player can dig each square that is not a rock, thus each board has a solution, and no search is necessary.
// It is pure: no React, no DOM and no side effects. The worker runs it. See "src/app/generator.ts".
import { firstGoodPuzzle } from "../../../shared/generate";
import { puzzleIdOf, type PuzzleBase } from "../../../shared/puzzle";
import { makeRandom, pickOne } from "../../../shared/random";
import { firstDay, isScheduled } from "../../daily";
import { findPuzzleProblems, levelRules, type BurrowPuzzle, type Square } from "./puzzle";

// A daily puzzle does not have the moles and the rocks of a daily puzzle of the last "gap" days.
// Easy has only 630 different boards. Without this rule, an easy board comes back after some weeks.
export const gap = 365;

// ---------- A random board ----------

// A whole number from "low" to "high". Both numbers are possible.
function between(random: () => number, low: number, high: number): number {
  return low + Math.floor(random() * (high - low + 1));
}

// A piece on a random empty square. The board always has an empty square, because the largest number of pieces
// (8 rocks and 4 moles on hard) is less than the number of squares.
function place(cells: Square[], square: Square, random: () => number) {
  const free = [...cells.keys()].filter((index) => cells[index] === ".");
  const index = pickOne(free, random);
  if (index !== undefined) cells[index] = square;
}

function rowsOf(size: number, cells: readonly Square[]): string[] {
  return Array.from({ length: size }, (_, row) =>
    cells.slice(row * size, row * size + size).join(""),
  );
}

// One random board for a seed. The same seed always gives the same board.
// Hard: it first puts the rocks on random squares. Then it puts the moles on random squares that are not rocks.
export function candidate(seed: number, base: PuzzleBase): BurrowPuzzle {
  const rules = levelRules[base.difficulty];
  const random = makeRandom(seed);
  const cells: Square[] = Array.from({ length: rules.size * rules.size }, () => ".");
  for (let count = between(random, rules.rocks.min, rules.rocks.max); count > 0; count -= 1) {
    place(cells, "#", random);
  }
  for (let count = rules.moles; count > 0; count -= 1) {
    place(cells, "M", random);
  }
  return { ...base, type: "burrow", board: rowsOf(rules.size, cells) };
}

// A good puzzle passes the data check.
export function isGoodPuzzle(puzzle: BurrowPuzzle): boolean {
  return findPuzzleProblems(puzzle).length === 0;
}

// ---------- The puzzle of an ID ----------

// Each random board passes the data check. In the daily schedule, more than 1 easy board in 3 is free.
// Thus the search always ends long before this limit.
const maxTries = 10_000;

// The text of a board, to compare two boards: the moles and the rocks.
function keyOf(board: readonly string[]): string {
  return board.join("/");
}

// The board of the first good puzzle from the seed of "id" that "isFree" accepts.
function firstBoard(
  id: string,
  base: PuzzleBase,
  isFree: (board: readonly string[]) => boolean,
): readonly string[] {
  return firstGoodPuzzle(
    id,
    maxTries,
    (seed) => candidate(seed, base),
    (puzzle) => isGoodPuzzle(puzzle) && isFree(puzzle.board),
  ).board;
}

// The board of each day from "firstDay" to "lastDay", for the level of "base". Each day takes the first good board
// from the seed of its ID that the last "gap" days did not show.
// Each browser runs the same schedule, thus each browser gets the same boards.
export function dailyBoards(base: PuzzleBase, lastDay: number): (readonly string[])[] {
  // The last day that showed each board.
  const lastUse = new Map<string, number>();
  const days: (readonly string[])[] = [];
  for (let day = firstDay; day <= lastDay; day += 1) {
    const board = firstBoard(
      puzzleIdOf("burrow", base.difficulty, day),
      base,
      (found) => day - (lastUse.get(keyOf(found)) ?? -Infinity) >= gap,
    );
    lastUse.set(keyOf(board), day);
    days.push(board);
  }
  return days;
}

// The puzzle of an ID. A daily puzzle from "firstDay" gets the board of its day in the schedule.
// Each other number gets the first good board from the seed of its ID, with no gap.
export function generate(base: PuzzleBase, number: number): BurrowPuzzle {
  const scheduled = isScheduled(number) ? dailyBoards(base, number).at(-1) : undefined;
  return { ...base, type: "burrow", board: scheduled ?? firstBoard(base.id, base, () => true) };
}
