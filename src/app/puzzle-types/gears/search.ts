import type { Gear } from "./puzzle";
import { areOverlapping, areTouching, traySizes, type Board } from "./rules-check";

// The fast search of Gears, for the generator only. It counts placements, and it uses no list for a placement.
// The generator needs some hundred searches for one puzzle. "solver.ts" has the plain search of the data check.
// "generator.test.ts" checks that the two searches agree.
//
// A set of gears is one whole number with one bit for each gear. Thus one step on the number is one step for each gear.
// Bit 0 is the handle gear. The next bits are the marked gears. Then each peg has one bit for each size of the tray.
// The largest board is hard: 1 handle gear, 3 marked gears and 9 pegs with 2 sizes are 22 bits. A set has 31 bits.

// For each gear, the set of the gears that touch it and the set of the gears that overlap it.
// Two gears on the same peg overlap, thus a peg never has two gears.
function tableOf(gears: readonly Gear[]) {
  const touches = gears.map(() => 0);
  const overlaps = gears.map(() => 0);
  for (const [bit, gear] of gears.entries()) {
    for (let other = 0; other < bit; other += 1) {
      const second = gears[other] ?? gear;
      const table = areTouching(gear, second)
        ? touches
        : areOverlapping(gear, second)
          ? overlaps
          : null;
      if (table === null) continue;
      table[bit] = (table[bit] ?? 0) | (1 << other);
      table[other] = (table[other] ?? 0) | (1 << bit);
    }
  }
  return { touches, overlaps };
}

// The gears that turn in each direction, or "null" when the gears are locked. "onBoard" is the set of all gears
// on the board. The search goes from the handle gear, one step of gears that touch after the other.
function directionsOf(touches: readonly number[], onBoard: number) {
  const turning = { clockwise: 1, anticlockwise: 0 };
  let isClockwise = true;
  let last = 1;
  while (last !== 0) {
    let next = 0;
    for (let rest = last; rest !== 0; rest &= rest - 1) {
      next |= touches[31 - Math.clz32(rest & -rest)] ?? 0;
    }
    next &= onBoard;
    isClockwise = !isClockwise;
    const side = isClockwise ? "clockwise" : "anticlockwise";
    last = next & ~turning[side];
    turning[side] |= next;
  }
  return (turning.clockwise & turning.anticlockwise) === 0 ? turning : null;
}

// The numbers of placements that have all gears of the tray on the pegs, with no overlap.
export type Counts = {
  // The placements that turn all marked gears.
  ways: number;
  // The placements that make each mark correct.
  correct: number;
  // The placements that make each mark correct when no gear must turn clockwise. It includes "correct".
  correctWithoutSign: number;
};

// The sets of the marked gears whose marks end at 12 o'clock after a turn in each direction, and the gears with ↻.
function marksOf({ handle, marked }: Board) {
  const setOf = (test: (gear: Board["marked"][number]) => boolean) =>
    marked.reduce((set, gear, index) => (test(gear) ? set | (2 << index) : set), 0);
  const hours = (teeth: number) => (12 * handle.teeth) / teeth;
  return {
    all: setOf(() => true),
    clockwise: setOf(({ mark, teeth }) => (mark + hours(teeth)) % 12 === 0),
    anticlockwise: setOf(({ mark, teeth }) => (mark - hours(teeth)) % 12 === 0),
    sign: setOf((gear) => gear.clockwise === true),
  };
}

// The counts for a board. With "usesFirstPeg", it counts only the placements that have a gear on the first peg.
// Thus the counts of a board with one more peg are the counts before it plus the counts of the new peg.
export function countPlacements(board: Board, usesFirstPeg = false): Counts {
  const sizes = traySizes(board);
  const left = sizes.map((size) => board.tray.filter((teeth) => teeth === size).length);
  const fixed = [board.handle, ...board.marked];
  const { touches, overlaps } = tableOf([
    ...fixed,
    ...board.pegs.flatMap(({ x, y }) => sizes.map((teeth) => ({ x, y, teeth }))),
  ]);
  const marks = marksOf(board);
  const counts: Counts = { ways: 0, correct: 0, correctWithoutSign: 0 };

  const count = (onBoard: number) => {
    const turning = directionsOf(touches, onBoard);
    if (turning === null) return;
    const { clockwise, anticlockwise } = turning;
    if (((clockwise | anticlockwise) & marks.all) !== marks.all) return;
    counts.ways += 1;
    const isUp =
      (clockwise & marks.all & ~marks.clockwise) === 0 &&
      (anticlockwise & marks.all & ~marks.anticlockwise) === 0;
    if (!isUp) return;
    counts.correctWithoutSign += 1;
    if ((anticlockwise & marks.sign) === 0) counts.correct += 1;
  };

  // This puts a gear of each size, or no gear, on the peg "peg" and on each peg after it.
  // "gears" is the number of gears that are in the tray.
  const put = (peg: number, gears: number, onBoard: number) => {
    if (gears === 0) {
      count(onBoard);
      return;
    }
    if (gears > board.pegs.length - peg) return;
    for (let size = 0; size < sizes.length; size += 1) {
      const gear = fixed.length + peg * sizes.length + size;
      const inTray = left[size] ?? 0;
      if (inTray === 0 || ((overlaps[gear] ?? 0) & onBoard) !== 0) continue;
      left[size] = inTray - 1;
      put(peg + 1, gears - 1, onBoard | (1 << gear));
      left[size] = inTray;
    }
    if (peg > 0 || !usesFirstPeg) put(peg + 1, gears, onBoard);
  };
  put(0, board.tray.length, (1 << fixed.length) - 1);
  return counts;
}
