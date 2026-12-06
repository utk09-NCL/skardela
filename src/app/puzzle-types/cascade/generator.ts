// The generator of Cascade puzzles. See "## Puzzles" in "rules.md".
// Easy and medium have a small number of puzzles. From "firstDay", the daily puzzles go through all of them,
// in one fixed random order. From "firstDay", the hard daily puzzles have a gap: see "dailyLayouts".
// Each other puzzle is a random puzzle from the seed of its ID.
// Each puzzle passes all data checks: "findPuzzleProblems" in "puzzle.ts" and "findSolutionProblems" in "solver.ts".
// It is pure: no React, no DOM and no side effects. The worker runs it. See "src/app/generator.ts".
import type { Difficulty } from "../../../shared/difficulty";
import { firstGoodPuzzle } from "../../../shared/generate";
import { puzzleIdOf, type PuzzleBase } from "../../../shared/puzzle";
import { makeRandom, pickOne, seedOf } from "../../../shared/random";
import { firstDay, isScheduled } from "../../daily";
import { findPuzzleProblems, levelRules, type CascadePuzzle, type SwitchMark } from "./puzzle";
import { dropBall, sides, switchCount, type Board, type Side } from "./rules-check";
import { findSolutionProblems } from "./solver";

// The board data of a puzzle: its locked switches and its bins. See "## Puzzle data" in "rules.md".
export type Layout = Pick<CascadePuzzle, "switches" | "bins">;

// The levels whose daily puzzles go through all puzzles of the level, from "firstDay".
export const orderedLevels: readonly Difficulty[] = ["easy", "medium"];

// The rows of "switches", from one mark for each switch in the order of "switchIndex".
function rowsOf(marks: readonly SwitchMark[], rows: number): string[] {
  return Array.from({ length: rows }, (_, row) =>
    marks.slice((row * (row + 1)) / 2, ((row + 1) * (row + 2)) / 2).join(""),
  );
}

// The text of "bins": "." for each bin, and the number of each ball in its bin.
function binsOf(targets: readonly number[], rows: number): string {
  const bins: string[] = Array.from({ length: rows + 1 }, () => ".");
  targets.forEach((bin, ball) => {
    bins[bin] = String(ball + 1);
  });
  return bins.join("");
}

// The mark of a locked switch that points to "side".
function lockMark(side: Side): SwitchMark {
  return side === "left" ? "<" : ">";
}

// A good layout passes all data checks. The search checks run only when the layout has no other problem,
// because the search needs a valid board.
export function isGoodLayout(layout: Layout, base: PuzzleBase): boolean {
  const puzzle: CascadePuzzle = { ...base, type: "cascade", ...layout };
  return findPuzzleProblems(puzzle).length === 0 && findSolutionProblems(puzzle).length === 0;
}

// ---------- All puzzles of a level ----------

// Each way to lock the switches of a level, in a fixed order: one locked switch first, then two locked switches.
// Each item has one mark for each switch, in the order of "switchIndex".
function allLocks(level: Difficulty): SwitchMark[][] {
  const { rows, locks } = levelRules[level];
  const count = switchCount(rows);
  const results: SwitchMark[][] = [];
  // It adds a locked switch after "from" to "marks", until "marks" has "left" more locked switches.
  const addLocks = (marks: SwitchMark[], from: number, left: number) => {
    if (left === 0) {
      results.push(marks);
      return;
    }
    for (let index = from; index < count; index += 1) {
      for (const side of sides) addLocks(marks.with(index, lockMark(side)), index + 1, left - 1);
    }
  };
  for (let locked = locks.min; locked <= locks.max; locked += 1) {
    addLocks(
      Array.from({ length: count }, () => "."),
      0,
      locked,
    );
  }
  return results;
}

// Each way to give each ball its own bin, in a fixed order. Item k of a result is the bin of ball k.
function allTargets(balls: number, bins: number): number[][] {
  if (balls === 0) return [[]];
  return allTargets(balls - 1, bins).flatMap((targets) =>
    Array.from({ length: bins }, (_, bin) => bin)
      .filter((bin) => !targets.includes(bin))
      .map((bin) => targets.concat(bin)),
  );
}

// All puzzles of the level that pass all data checks, in a fixed order. See "## Puzzles" in "rules.md":
// "A puzzle is its locked switches and its bins."
export function allLayouts(level: Difficulty): Layout[] {
  const { rows, balls } = levelRules[level];
  const base: PuzzleBase = { id: "", difficulty: level, author: "", license: "CC-BY-4.0" };
  const targets = allTargets(balls, rows + 1);
  return allLocks(level).flatMap((marks) => {
    const switches = rowsOf(marks, rows);
    return targets
      .map((ballBins) => ({ switches, bins: binsOf(ballBins, rows) }))
      .filter((layout) => isGoodLayout(layout, base));
  });
}

// The same list in a new order. The same seed always gives the same order. It does not change "items".
function shuffled<Item>(items: readonly Item[], seed: number): Item[] {
  const random = makeRandom(seed);
  const result = [...items];
  // The Fisher-Yates shuffle: each order has the same chance.
  for (let last = result.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1));
    const item = result[last];
    const swap = result[other];
    if (item === undefined || swap === undefined) continue;
    result[last] = swap;
    result[other] = item;
  }
  return result;
}

// The order of the daily puzzles of each scheduled level. The search of all puzzles takes some time,
// thus each level makes its order one time, at the first daily puzzle of the level.
const orders = new Map<Difficulty, readonly Layout[]>();

// All puzzles of the level in one fixed random order. The seed is fixed, thus each browser gets the same order.
export function dailyOrder(level: Difficulty): readonly Layout[] {
  let order = orders.get(level);
  if (order === undefined) {
    order = shuffled(allLayouts(level), seedOf(`cascade-${level}-order`));
    orders.set(level, order);
  }
  return order;
}

// ---------- A random puzzle ----------

// A whole number from "low" to "high". Both numbers are possible.
function between(random: () => number, low: number, high: number): number {
  return low + Math.floor(random() * (high - low + 1));
}

function randomSide(random: () => number): Side {
  return random() < 0.5 ? "left" : "right";
}

// One random puzzle for a seed, or "null" when two balls land in the same bin. The same seed always gives
// the same result. See "## Puzzles" in "rules.md": it locks 1 or 2 random switches, each to a random side,
// and gives each other switch a random side. Then it drops the balls. The bins where they land are the bins.
// The hard daily puzzles try many seeds (see "dailyLayouts"). Thus it makes the text of the puzzle only at the end.
export function candidate(seed: number, level: Difficulty): Layout | null {
  const { rows, balls, locks } = levelRules[level];
  const random = makeRandom(seed);
  const lockSides: (Side | null)[] = Array.from({ length: switchCount(rows) }, () => null);
  for (let count = between(random, locks.min, locks.max); count > 0; count -= 1) {
    const free = [...lockSides.keys()].filter((index) => lockSides[index] === null);
    const index = pickOne(free, random);
    if (index !== undefined) lockSides[index] = randomSide(random);
  }
  const board: Board = { rows, locks: lockSides, targets: [] };
  let setting: readonly Side[] = lockSides.map((lock) => lock ?? randomSide(random));
  const targets: number[] = [];
  for (let ball = 0; ball < balls; ball += 1) {
    const drop = dropBall(board, setting);
    if (targets.includes(drop.bin)) return null;
    targets.push(drop.bin);
    setting = drop.after;
  }
  const marks = lockSides.map((lock) => (lock === null ? "." : lockMark(lock)));
  return { switches: rowsOf(marks, rows), bins: binsOf(targets, rows) };
}

// ---------- The puzzle of an ID ----------

// About 1 hard seed in 50 gives a good puzzle, and more on the other levels.
// Thus the search always ends long before this limit.
const maxTries = 10_000;

// The first good random puzzle from the seed of "id" that "isFree" accepts.
function randomLayout(
  id: string,
  base: PuzzleBase,
  isFree: (layout: Layout) => boolean = () => true,
): Layout {
  return firstGoodPuzzle(
    id,
    maxTries,
    (seed) => candidate(seed, base.difficulty),
    (layout) => isGoodLayout(layout, base) && isFree(layout),
  );
}

// The puzzle of the day "number" in the order of an easy or a medium level. After the last puzzle of the order,
// the order starts again. "undefined" when the level has no puzzle.
function orderedLayout(level: Difficulty, number: number): Layout | undefined {
  const order = dailyOrder(level);
  return order[(number - firstDay) % order.length];
}

// rules.md: "From 16 November 2026, a hard daily puzzle does not have the locked switches and the bins of a hard
// daily puzzle of the last 365 days." and "A random puzzle and a daily puzzle before 16 November 2026 do not obey
// the 365-day rule."
export const gap = 365;

// The text of a layout, to compare two layouts.
function keyOf(layout: Layout): string {
  return `${layout.switches.join("/")} ${layout.bins}`;
}

// The hard daily puzzle of each day from "firstDay" to "lastDay". Each day takes the first good random puzzle
// from the seed of its ID that the last "gap" days did not show.
// Each browser runs the same schedule, thus each browser gets the same puzzles.
export function dailyLayouts(base: PuzzleBase, lastDay: number): Layout[] {
  // The last day that showed each layout.
  const lastUse = new Map<string, number>();
  const days: Layout[] = [];
  for (let day = firstDay; day <= lastDay; day += 1) {
    const layout = randomLayout(
      puzzleIdOf("cascade", base.difficulty, day),
      base,
      (found) => day - (lastUse.get(keyOf(found)) ?? -Infinity) >= gap,
    );
    lastUse.set(keyOf(layout), day);
    days.push(layout);
  }
  return days;
}

// The daily puzzle of a day from "firstDay": the puzzle of its day in the order of an easy or a medium level,
// or in "dailyLayouts" of the hard level. "undefined" for a number that is not in the schedules.
function dailyLayout(base: PuzzleBase, number: number): Layout | undefined {
  if (!isScheduled(number)) return undefined;
  const level = base.difficulty;
  return orderedLevels.includes(level)
    ? orderedLayout(level, number)
    : dailyLayouts(base, number).at(-1);
}

// The puzzle of an ID: the daily puzzle of its day from "firstDay", or else the first good random puzzle
// from the seed of its ID.
export function generate(base: PuzzleBase, number: number): CascadePuzzle {
  const layout = dailyLayout(base, number) ?? randomLayout(base.id, base);
  return { ...base, type: "cascade", ...layout };
}
