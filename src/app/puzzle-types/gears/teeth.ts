import type { Gear } from "./puzzle";
import { areTouching, gearAt, itemsOf, type Board, type Placement } from "./rules-check";

// The angles of the teeth on the screen. They are only for the look: the teeth of two gears that touch fit together,
// before, during and after a turn. The rules and the marks do not use them.

// The angle of the direction from one gear to a different gear, clockwise from the top, in degrees.
function directionTo(from: Gear, to: Gear): number {
  return (Math.atan2(to.x - from.x, from.y - to.y) * 180) / Math.PI;
}

// The angle of "gear", so that its teeth fit between the teeth of a gear "first" that has the angle "angle".
// At the place where the two gears touch, a tooth of one gear is opposite a gap of the other gear.
function fittingAngle(first: Gear, angle: number, gear: Gear): number {
  const direction = directionTo(first, gear);
  // The part of one tooth and its gap, from 0 to 1, that is past the place where the gears touch.
  const past = ((direction - angle) * first.teeth) / 360;
  return direction + 180 - ((0.5 - past) * 360) / gear.teeth;
}

// The angle of each gear in degrees, in the order of "itemsOf". An empty peg has 0.
// It goes from gear to gear, first from the handle gear, and then from each gear that has no angle yet.
export function toothAngles(board: Board, placement: Placement): readonly number[] {
  const gears = itemsOf(board).map((item) => gearAt(board, placement, item));
  const angles = new Map<Gear, number>();
  const addFrom = (first: Gear, angle: number) => {
    angles.set(first, angle);
    for (const gear of gears) {
      if (gear !== null && !angles.has(gear) && areTouching(first, gear)) {
        addFrom(gear, fittingAngle(first, angle, gear));
      }
    }
  };
  for (const gear of gears) {
    if (gear !== null && !angles.has(gear)) addFrom(gear, 0);
  }
  return gears.map((gear) => (gear === null ? 0 : (angles.get(gear) ?? 0)));
}
