import {
  isAlmostTouching,
  isOnBoard,
  minPegDistance,
  radiusOf,
  squaredDistance,
  type Gear,
  type Point,
  type Teeth,
} from "./puzzle";
import type { Board } from "./rules-check";

// The places of gears and pegs that the generator can use. See "## Puzzle data" in "rules.md".

// For each sum of two radii, from 20 to 40 units: each step in whole numbers from the centre of a gear to the centre
// of a gear that it touches. The radii are 10, 15 and 20 units, thus each sum has 12 steps or more.
// For example, 12² + 16² = 20².
const touchSteps = new Map(
  [20, 25, 30, 35, 40].map((reach) => {
    const numbers = Array.from({ length: 2 * reach + 1 }, (_, index) => index - reach);
    const steps = numbers.flatMap((x) =>
      numbers.filter((y) => x * x + y * y === reach * reach).map((y): Point => ({ x, y })),
    );
    return [reach, steps];
  }),
);

// Each place where a gear with "teeth" touches "gear", and where a gear with the radius "radius" is fully on a board
// with the size "size".
export function placesBeside(gear: Gear, teeth: Teeth, radius: number, size: number): Point[] {
  const steps = touchSteps.get(radiusOf(gear.teeth) + radiusOf(teeth)) ?? [];
  return steps
    .map((step) => ({ x: gear.x + step.x, y: gear.y + step.y }))
    .filter((place) => isOnBoard(place, radius, size));
}

// The radius of the largest gear of a tray. This gear must be fully on the board on each peg.
// "sizes" is the result of "traySizes", from the smallest to the largest. The other functions use it too.
export function largestRadius(sizes: readonly Teeth[]): number {
  return radiusOf(sizes.at(-1) ?? 16);
}

// "true" when a fixed gear and a peg can be on the same board: the smallest gear of the tray fits on the peg,
// and no gear of the tray looks as if it touches the fixed gear, but does not.
export function isGoodGearAndPeg(gear: Gear, peg: Point, sizes: readonly Teeth[]): boolean {
  const radius = radiusOf(gear.teeth);
  const smallest = radiusOf(sizes[0] ?? 8) + radius;
  return (
    squaredDistance(gear, peg) >= smallest * smallest &&
    sizes.every((teeth) => !isAlmostTouching(gear, peg, radiusOf(teeth) + radius))
  );
}

// "true" when two pegs can be on the same board.
function isGoodPegPair(first: Point, second: Point, sizes: readonly Teeth[]): boolean {
  return (
    squaredDistance(first, second) >= minPegDistance * minPegDistance &&
    sizes.every((one) =>
      sizes.every((other) => !isAlmostTouching(first, second, radiusOf(one) + radiusOf(other))),
    )
  );
}

// "true" when a new peg can be on the board, with the gears and the pegs that are on it.
// It does not check the edge of the board. "placesBeside" does this.
export function isGoodPeg(peg: Point, board: Board, sizes: readonly Teeth[]): boolean {
  return (
    [board.handle, ...board.marked].every((gear) => isGoodGearAndPeg(gear, peg, sizes)) &&
    board.pegs.every((other) => isGoodPegPair(peg, other, sizes))
  );
}
