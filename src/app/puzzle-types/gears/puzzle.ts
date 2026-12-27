import type { Difficulty } from "../../../shared/difficulty";
import type { PuzzleBase } from "../../../shared/puzzle";

// The numbers of teeth that a gear can have, from the smallest to the largest. See "## Board" in "rules.md".
export const teethCounts = [8, 12, 16] as const;
export type Teeth = (typeof teethCounts)[number];

// A place on the board, in units. "x" is the distance from the left edge, and "y" is the distance from the top edge.
export type Point = { readonly x: number; readonly y: number };

// A gear on the board. Its place is its centre.
export type Gear = Point & { readonly teeth: Teeth };

export type MarkedGear = Gear & {
  // The hour of the mark at the start, from 1 to 11. 12 o'clock is the top.
  readonly mark: number;
  // Only one marked gear of a hard puzzle has it, with the value "true": it shows ↻ and must turn clockwise.
  readonly clockwise?: boolean;
};

export type GearsPuzzle = PuzzleBase & {
  readonly type: "gears";
  readonly handle: Gear;
  // In the order of their numbers. The first one is marked gear 1.
  readonly marked: readonly MarkedGear[];
  // In the order of their letters. The first one is peg A.
  readonly pegs: readonly Point[];
  // The teeth of each gear in the tray, from the smallest to the largest, for example [8, 8, 12].
  readonly tray: readonly Teeth[];
};

export type LevelRules = {
  // The width and the height of the board, in units.
  readonly size: number;
  readonly pegs: number;
  // The number of gears in the tray.
  readonly tray: number;
  // The number of marked gears.
  readonly marked: number;
  // The teeth that a gear of the tray can have.
  readonly trayTeeth: readonly Teeth[];
  // "true" when one marked gear must turn clockwise.
  readonly hasClockwise: boolean;
  // The smallest number of placements that turn all marked gears. The correct placement is one of them.
  readonly minWays: number;
};

// The table in "## Board" of "rules.md", and the numbers of "## Puzzle data".
export const levelRules: Record<Difficulty, LevelRules> = {
  easy: {
    size: 90,
    pegs: 6,
    tray: 2,
    marked: 2,
    trayTeeth: [8, 12, 16],
    hasClockwise: false,
    minWays: 2,
  },
  medium: {
    size: 100,
    pegs: 7,
    tray: 3,
    marked: 3,
    trayTeeth: [8, 12],
    hasClockwise: false,
    minWays: 3,
  },
  hard: {
    size: 110,
    pegs: 9,
    tray: 4,
    marked: 3,
    trayTeeth: [8, 12],
    hasClockwise: true,
    minWays: 3,
  },
};

// The smallest distance between two pegs, in units. "Two pegs are less than 15 units apart" is a problem.
export const minPegDistance = 15;

// Two gears look as if they touch when the difference between their distance and the sum of their radii is more
// than 0 and less than this number of units.
export const minGap = 2;

// The radius of a gear, in units: 10 for 8 teeth, 15 for 12 teeth and 20 for 16 teeth. See "## Board".
export function radiusOf(teeth: Teeth): number {
  return (teeth * 5) / 4;
}

// The square of the distance between two places. With whole numbers, it is exact. Thus a distance that is exactly
// on a limit gives the correct result: compare it with the square of the limit.
export function squaredDistance(first: Point, second: Point): number {
  const dx = first.x - second.x;
  const dy = first.y - second.y;
  return dx * dx + dy * dy;
}

// "true" when two gears look as if they touch, but they do not. "reach" is the sum of their radii. See "minGap".
export function isAlmostTouching(first: Point, second: Point, reach: number): boolean {
  const square = squaredDistance(first, second);
  const near = reach - minGap;
  const far = reach + minGap;
  return square !== reach * reach && square > near * near && square < far * far;
}

// "true" when a gear with this radius is fully on a board of this size. A gear can reach the edge.
export function isOnBoard({ x, y }: Point, radius: number, size: number): boolean {
  return Math.min(x, y) >= radius && Math.max(x, y) <= size - radius;
}

// The order of the numbers and the letters: from the top to the bottom, and at the same height from the left
// to the right. The result is less than 0 when "first" goes before "second".
export function compareByPlace(first: Point, second: Point): number {
  return first.y - second.y || first.x - second.x;
}

// The data check of the puzzle, with no search. It gives one text or more for a puzzle with a problem,
// and an empty list for a puzzle with no problems. It finds these problems from "## Puzzle data" in "rules.md":
// - The number of pegs, of gears in the tray or of marked gears is not the number of its level (see "levelRules").
// - A gear does not have 8, 12 or 16 teeth, or the tray of a medium or a hard puzzle has a 16-tooth gear.
// - "x" or "y" is not a whole number, or "mark" is not a whole number from 1 to 11.
// - Hard does not have exactly one marked gear with "clockwise": true, or an easy or a medium puzzle has one.
// - The marked gears, the pegs or the gears of the tray are not in their order. Marked gears and pegs go from the top
//   to the bottom, and at the same height from the left to the right. The tray goes from the smallest to the largest.
// - The handle gear or a marked gear goes over the edge of the board. A gear that only reaches the edge is good.
// - The largest gear of the tray goes over the edge of the board on a peg.
// - Two of the handle gear and the marked gears touch or overlap.
// - On a peg, the smallest gear of the tray overlaps the handle gear or a marked gear.
// - Two pegs are less than "minPegDistance" apart.
// - Two gears look as if they touch, but they do not. See "minGap". The check examines each pair of the handle gear,
//   the marked gears and each size of the tray on each peg. It uses each size of the tray on the two pegs of a pair,
//   also when the tray has only one gear of that size.
// The checks that need a search are in "findSolutionProblems" in "solver.ts".
export function findPuzzleProblems(puzzle: GearsPuzzle): string[] {
  return [...fieldChecks(puzzle), ...placeChecks(puzzle)]
    .filter(([isProblem]) => isProblem)
    .map(([, problem]) => problem);
}

// One check: "true" when the puzzle has the problem, and the text of the problem.
type Check = readonly [boolean, string];

// The checks of the numbers, the values and the order of the fields.
function fieldChecks({ handle, marked, pegs, tray, difficulty: level }: GearsPuzzle): Check[] {
  const rules = levelRules[level];
  const fixed = [handle, ...marked];
  const signs = marked.filter((gear) => gear.clockwise === true).length;
  return [
    [
      pegs.length !== rules.pegs || tray.length !== rules.tray || marked.length !== rules.marked,
      `The level "${level}" must have ${rules.pegs} pegs, ${rules.tray} gears in the tray and ${rules.marked} marked gears.`,
    ],
    [
      fixed.some((gear) => !teethCounts.includes(gear.teeth)) ||
        tray.some((teeth) => !rules.trayTeeth.includes(teeth)),
      `The handle gear and each marked gear must have ${teethCounts.join(", ")} teeth. On the level "${level}", each gear of the tray must have ${rules.trayTeeth.join(", ")} teeth.`,
    ],
    [
      [...fixed, ...pegs].some(({ x, y }) => !Number.isInteger(x) || !Number.isInteger(y)),
      'Each "x" and each "y" must be a whole number.',
    ],
    [
      marked.some(({ mark }) => !Number.isInteger(mark) || mark < 1 || mark > 11),
      'Each "mark" must be a whole number from 1 to 11.',
    ],
    [
      signs !== (rules.hasClockwise ? 1 : 0),
      `The level "${level}" must have ${rules.hasClockwise ? "one marked gear" : "no marked gear"} with "clockwise". The puzzle has ${signs}.`,
    ],
    [
      !isInOrder(marked, compareByPlace) || !isInOrder(pegs, compareByPlace),
      "The marked gears and the pegs must go from the top to the bottom, and at the same height from the left to the right.",
    ],
    [
      !isInOrder(tray, (first, second) => first - second),
      '"tray" must go from the smallest gear to the largest.',
    ],
  ];
}

// The checks of the places on the board.
function placeChecks(puzzle: GearsPuzzle): Check[] {
  const { handle, marked, pegs, tray, difficulty } = puzzle;
  const { size } = levelRules[difficulty];
  const fixed = [handle, ...marked];
  const radii = tray.map((teeth) => radiusOf(teeth));
  const smallest = Math.min(...radii);
  const largest = Math.max(...radii);
  return [
    [
      fixed.some((gear) => !isOnBoard(gear, radiusOf(gear.teeth), size)),
      "The handle gear and each marked gear must be fully on the board.",
    ],
    [
      pegs.some((peg) => !isOnBoard(peg, largest, size)),
      "On each peg, the largest gear of the tray must be fully on the board.",
    ],
    [
      hasPair(fixed, (first, second) => {
        const reach = radiusOf(first.teeth) + radiusOf(second.teeth);
        return squaredDistance(first, second) <= reach * reach;
      }),
      "The handle gear and the marked gears must not touch or overlap each other.",
    ],
    [
      pegs.some((peg) =>
        fixed.some((gear) => isCloser(peg, gear, smallest + radiusOf(gear.teeth))),
      ),
      "On each peg, the smallest gear of the tray must not overlap the handle gear or a marked gear.",
    ],
    [
      hasPair(pegs, (first, second) => isCloser(first, second, minPegDistance)),
      `Each peg must be ${minPegDistance} units or more from each other peg.`,
    ],
    [
      hasAlmostTouch(puzzle),
      `Two gears must not look as if they touch: their distance must be the sum of their radii, or ${minGap} units or more from it.`,
    ],
  ];
}

// "true" when the distance between two places is less than "distance".
function isCloser(first: Point, second: Point, distance: number): boolean {
  return squaredDistance(first, second) < distance * distance;
}

// "true" when a pair of two different items of the list passes the test.
function hasPair<Item>(items: readonly Item[], test: (first: Item, second: Item) => boolean) {
  return items.some((first, index) => items.slice(index + 1).some((second) => test(first, second)));
}

// "true" when no item goes before the item in front of it.
function isInOrder<Item>(items: readonly Item[], compare: (first: Item, second: Item) => number) {
  return items.every((item, index) => {
    const before = items[index - 1];
    return before === undefined || compare(before, item) <= 0;
  });
}

// "true" when two gears look as if they touch, but they do not. Each peg can have a gear of each size of the tray,
// also when the tray has only one gear of that size.
function hasAlmostTouch({ handle, marked, pegs, tray }: GearsPuzzle): boolean {
  const places = [
    ...[handle, ...marked].map((gear) => ({ at: gear as Point, sizes: [gear.teeth] })),
    ...pegs.map((at) => ({ at, sizes: [...new Set(tray)] })),
  ];
  return hasPair(places, (first, second) =>
    first.sizes.some((one) =>
      second.sizes.some((other) =>
        isAlmostTouching(first.at, second.at, radiusOf(one) + radiusOf(other)),
      ),
    ),
  );
}
