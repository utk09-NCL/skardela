import { describe, expect, it } from "vitest";
import type { Gear, GearsPuzzle } from "./puzzle";
import example from "./examples/gears-0000.json";
import { itemsOf, type Placement } from "./rules-check";
import { toothAngles } from "./teeth";

const board = example as GearsPuzzle;
// The correct placement of the example: the 8-tooth gear on peg C and the 12-tooth gear on peg D.
const placement: Placement = [null, null, 8, 12, null, null];
const onPegC: Gear = { x: 40, y: 30, teeth: 8 };
const onPegD: Gear = { x: 65, y: 30, teeth: 12 };
// The two marked gears of the example.
const first: Gear = { x: 20, y: 15, teeth: 12 };
const second: Gear = { x: 22, y: 54, teeth: 16 };

// The place on the teeth of "gear" that points to "other", in teeth. The middle of a tooth is a whole number,
// and the middle of a gap is half a tooth more.
function toothPlace(gear: Gear, angle: number, other: Gear): number {
  const direction = (Math.atan2(other.x - gear.x, gear.y - other.y) * 180) / Math.PI;
  return ((direction - angle) * gear.teeth) / 360;
}

describe("gears tooth angles", () => {
  // The two gears turn in opposite directions, thus the sum of the two places stays the same during a turn.
  // The sum is half a tooth when a tooth of one gear is opposite a gap of the other gear.
  it("puts a tooth of a gear opposite a gap of each gear that it touches", () => {
    const [handle = 0, marked1 = 0, marked2 = 0, , , pegC = 0, pegD = 0] = toothAngles(
      board,
      placement,
    );
    const pairs: [Gear, number, Gear, number][] = [
      [board.handle, handle, onPegD, pegD],
      [onPegD, pegD, onPegC, pegC],
      [onPegC, pegC, first, marked1],
      [onPegC, pegC, second, marked2],
    ];
    for (const [gear, angle, other, otherAngle] of pairs) {
      const sum = toothPlace(gear, angle, other) + toothPlace(other, otherAngle, gear);
      expect(sum - Math.floor(sum)).toBeCloseTo(0.5);
    }
  });

  it("gives 0 for an empty peg and for a gear that touches no gear", () => {
    const empty = board.pegs.map(() => null);
    expect(toothAngles(board, empty)).toEqual(itemsOf(board).map(() => 0));
  });
});
