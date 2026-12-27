import { pickOne } from "../../../shared/random";
import {
  compareByPlace,
  minGap,
  radiusOf,
  squaredDistance,
  teethCounts,
  type Gear,
  type LevelRules,
  type MarkedGear,
  type Point,
  type Teeth,
} from "./puzzle";
import { isGoodGearAndPeg, isGoodPeg, largestRadius, placesBeside } from "./places";
import { traySizes, type Board } from "./rules-check";

// The correct placement of a new puzzle: the train. The generator puts the handle gear on a random place.
// Then it adds the gears of the tray and the marked gears one at a time. Each new gear touches only one gear that is
// on the board: its parent. Thus the gears never lock. See "## Puzzles" in "rules.md".

// A gear of the train. "parent" is the gear that turns it. The handle gear has no parent.
type TrainGear = Gear & { readonly direction: 1 | -1; readonly parent: TrainGear | null };

// A gear at a place where it touches "parent". It turns in the opposite direction.
function gearBeside(parent: TrainGear, { x, y }: Point, teeth: Teeth): TrainGear {
  return { x, y, teeth, direction: parent.direction === 1 ? -1 : 1, parent };
}

// "true" when a new gear touches no gear but its parent, and does not look as if it touches a different gear.
function touchesOnlyParent(gear: TrainGear, others: readonly TrainGear[]): boolean {
  return others.every((other) => {
    const reach = radiusOf(gear.teeth) + radiusOf(other.teeth) + minGap;
    return other === gear.parent || squaredDistance(gear, other) >= reach * reach;
  });
}

// The hours that a mark moves in one turn of the handle, from 0 to 11.
// With 0 hours, the mark ends at its start, thus the generator does not use such a gear.
// With 6 hours, a mark at 6 o'clock ends at the top in the two directions.
function hoursOf(handle: Teeth, teeth: Teeth): number {
  return ((12 * handle) / teeth) % 12;
}

// The handle gear at a random place. On hard, the mark of the gear with ↻ must end at the top in the two directions.
// If not, the player does not need the ↻. Only a handle gear with 8 or 12 teeth can do this.
function makeHandle({ size, hasClockwise }: LevelRules, random: () => number): TrainGear {
  const choices = teethCounts.filter(
    (handle) => !hasClockwise || teethCounts.some((teeth) => hoursOf(handle, teeth) === 6),
  );
  const teeth = pickOne(choices, random) ?? 8;
  const radius = radiusOf(teeth);
  const place = () => radius + Math.floor(random() * (size - 2 * radius + 1));
  return { x: place(), y: place(), teeth, direction: 1, parent: null };
}

// How many random places the generator tries for each gear of the tray.
const placeTries = 12;

// The gears of the tray on their correct pegs, or "null" when a gear has no place.
// Each gear touches one of the last three gears. Thus the gears make a line or a tree with short branches.
function addTrayGears(
  handle: TrainGear,
  tray: readonly Teeth[],
  sizes: readonly Teeth[],
  size: number,
  random: () => number,
): TrainGear[] | null {
  const gears: TrainGear[] = [];
  for (const teeth of tray) {
    const train = [handle, ...gears];
    const board: Board = { handle, marked: [], pegs: gears, tray };
    const tryPlace = (): TrainGear | null => {
      const parent = pickOne(train.slice(-3), random) ?? handle;
      const place = pickOne(placesBeside(parent, teeth, largestRadius(sizes), size), random);
      if (place === undefined) return null;
      const gear = gearBeside(parent, place, teeth);
      return touchesOnlyParent(gear, train) && isGoodPeg(gear, board, sizes) ? gear : null;
    };
    let gear = tryPlace();
    for (let attempt = 1; gear === null && attempt < placeTries; attempt += 1) gear = tryPlace();
    if (gear === null) return null;
    gears.push(gear);
  }
  return gears;
}

// Each marked gear that can touch one gear of the tray and no other gear.
function possibleMarkedGears(
  handle: TrainGear,
  trayGears: readonly TrainGear[],
  sizes: readonly Teeth[],
  size: number,
): TrainGear[] {
  const train = [handle, ...trayGears];
  const turning = teethCounts.filter((teeth) => hoursOf(handle.teeth, teeth) !== 0);
  return trayGears
    .flatMap((parent) =>
      turning.flatMap((teeth) =>
        placesBeside(parent, teeth, radiusOf(teeth), size).map((place) =>
          gearBeside(parent, place, teeth),
        ),
      ),
    )
    .filter(
      (gear) =>
        touchesOnlyParent(gear, train) &&
        trayGears.every((peg) => isGoodGearAndPeg(gear, peg, sizes)),
    );
}

// The gears of the tray that turn no gear. Each gear of the tray must turn a gear, thus they need a marked gear.
function findIdleGears(trayGears: readonly TrainGear[], marked: readonly TrainGear[]) {
  const parents = new Set([...trayGears, ...marked].map((gear) => gear.parent));
  return trayGears.filter((gear) => !parents.has(gear));
}

// Random marked gears from the list "possible", or "null" when the random choices are not good.
// - On hard, the first gear is the gear with ↻. Its mark ends at the top in the two directions, and it turns clockwise.
//   It always touches a gear that turns no other gear, because almost no good puzzle has it at a different place.
// - The mark of the last gear ends at the top in only one direction. Thus the player must find the directions.
function chooseMarkedGears(
  handle: TrainGear,
  trayGears: readonly TrainGear[],
  possible: readonly TrainGear[],
  { marked: count, hasClockwise }: LevelRules,
  random: () => number,
): TrainGear[] | null {
  const marked: TrainGear[] = [];
  while (marked.length < count) {
    const hasSign = hasClockwise && marked.length === 0;
    const isLast = marked.length === count - 1;
    const good = possible.filter((gear) => {
      const isTwoWay = hoursOf(handle.teeth, gear.teeth) === 6;
      if (hasSign && (!isTwoWay || gear.direction === -1)) return false;
      return !(isLast && isTwoWay) && touchesOnlyParent(gear, marked);
    });
    const idle = new Set<TrainGear | null>(findIdleGears(trayGears, marked));
    const needed = good.filter((gear) => idle.has(gear.parent));
    const gear = pickOne(hasSign || needed.length > 0 ? needed : good, random);
    if (gear === undefined) return null;
    marked.push(gear);
  }
  return findIdleGears(trayGears, marked).length === 0 ? marked : null;
}

// The board of a train, with only the pegs of the correct placement. Each mark turns back from 12 o'clock to its start.
function boardOf(
  handle: TrainGear,
  trayGears: readonly TrainGear[],
  marked: readonly TrainGear[],
  hasClockwise: boolean,
): Board {
  const withMark = ({ x, y, teeth, direction }: TrainGear, index: number): MarkedGear => {
    const hours = hoursOf(handle.teeth, teeth);
    const mark = direction === 1 ? 12 - hours : hours;
    return { x, y, teeth, mark, ...(hasClockwise && index === 0 ? { clockwise: true } : {}) };
  };
  return {
    handle: { x: handle.x, y: handle.y, teeth: handle.teeth },
    marked: marked.map((gear, index) => withMark(gear, index)).toSorted(compareByPlace),
    pegs: trayGears.map(({ x, y }) => ({ x, y })),
    tray: trayGears.map((gear) => gear.teeth).toSorted((first, second) => first - second),
  };
}

// How many times the generator puts marked gears on the same gears of the tray.
const markTries = 6;

// Some random boards with only the pegs of their correct placement. The list is empty when the random choices are
// not good. All boards have the same handle gear and the same gears of the tray, because this is faster.
export function* makeTrains(rules: LevelRules, random: () => number): Generator<Board> {
  const handle = makeHandle(rules, random);
  // On easy, a tray with a 16-tooth gear gives almost no good puzzle, because each peg then needs space for this gear.
  const tray = Array.from({ length: rules.tray }, () => pickOne(rules.trayTeeth, random) ?? 8);
  const sizes = traySizes({ handle, marked: [], pegs: [], tray });
  const trayGears = addTrayGears(handle, tray, sizes, rules.size, random);
  if (trayGears === null) return;
  // On hard, the gear with ↻ turns clockwise, and it needs a gear that turns no other gear.
  const canHaveSign = findIdleGears(trayGears, []).some((gear) => gear.direction === -1);
  if (rules.hasClockwise && !canHaveSign) return;
  const possible = possibleMarkedGears(handle, trayGears, sizes, rules.size);
  for (let attempt = 0; attempt < markTries; attempt += 1) {
    const marked = chooseMarkedGears(handle, trayGears, possible, rules, random);
    if (marked !== null) yield boardOf(handle, trayGears, marked, rules.hasClockwise);
  }
}
