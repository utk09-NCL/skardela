import { radiusOf, squaredDistance, type Gear, type GearsPuzzle, type Teeth } from "./puzzle";

// The pure rules of Gears: which gears touch, which gears turn, and which marks are correct.
// No React and no side effects.
//
// Pegs and marked gears count from 0 in the code. "rules.md" gives a letter to each peg and a number to each marked
// gear. Thus "peg A" is peg 0, and "marked gear 1" is marked gear 0.
//
// All distances use whole numbers: compare the square of the distance with the square of the sum of the radii.
// Thus "exactly the sum of their two radii" has no error from a square root.

// The board as the game uses it. It does not change during a game. A puzzle is a board, with no conversion.
// The functions of this file do not check the level, thus a test can use a small board.
export type Board = Pick<GearsPuzzle, "handle" | "marked" | "pegs" | "tray">;

// The gears of the tray on the pegs. One item for each peg: the teeth of its gear, or "null" for an empty peg.
// A swap of two gears with the same teeth gives the same placement, because an item has only the teeth.
export type Placement = readonly (Teeth | null)[];

// An item that the player can select: the handle gear, a marked gear or a peg. See "## Controls".
// An item is also the name of a gear on the board. For a gear of the tray, it is the peg of the gear.
export type Item =
  | { readonly type: "handle" }
  | { readonly type: "marked"; readonly index: number }
  | { readonly type: "peg"; readonly index: number };

// 1: clockwise. -1: anticlockwise. 0: the gear does not turn.
export type Direction = 1 | -1 | 0;

// The directions of all gears after "Turn handle".
export type Turn = {
  // "true" when the gears are locked. Then each direction is 0, also the direction of the handle gear.
  readonly isLocked: boolean;
  // 1, or 0 when the gears are locked.
  readonly handle: Direction;
  // One item for each marked gear.
  readonly marked: readonly Direction[];
  // One item for each peg. An empty peg has 0.
  readonly pegs: readonly Direction[];
};

// All items of the board, in the order of the arrow keys: the handle gear, the marked gears, then the pegs.
export function itemsOf(board: Board): readonly Item[] {
  return [
    { type: "handle" },
    ...board.marked.map((_, index) => ({ type: "marked", index }) as const),
    ...board.pegs.map((_, index) => ({ type: "peg", index }) as const),
  ];
}

// "true" when the two items are the same item of the board.
export function isSameItem(first: Item, second: Item): boolean {
  if (first.type === "handle" || second.type === "handle") return first.type === second.type;
  return first.type === second.type && first.index === second.index;
}

// The gear of an item, with its place and its teeth. It is "null" for an empty peg.
export function gearAt(board: Board, placement: Placement, item: Item): Gear | null {
  if (item.type === "handle") return board.handle;
  if (item.type === "marked") return board.marked[item.index] ?? null;
  const peg = board.pegs[item.index];
  const teeth = placement[item.index] ?? null;
  return peg === undefined || teeth === null ? null : { x: peg.x, y: peg.y, teeth };
}

// The square of the distance at which the two gears touch: the sum of their two radii.
function squaredReach(first: Gear, second: Gear): number {
  const reach = radiusOf(first.teeth) + radiusOf(second.teeth);
  return reach * reach;
}

// "true" when the distance between the centres is exactly the sum of the two radii.
export function areTouching(first: Gear, second: Gear): boolean {
  return squaredDistance(first, second) === squaredReach(first, second);
}

// "true" when the distance between the centres is less than the sum of the two radii.
export function areOverlapping(first: Gear, second: Gear): boolean {
  return squaredDistance(first, second) < squaredReach(first, second);
}

// The placement at the start: each peg is empty.
export function emptyPlacement(board: Board): Placement {
  return board.pegs.map(() => null);
}

// The sizes of the gears of the tray at the start, from the smallest to the largest, each size one time.
// It gives the gear keys and their order. For the tray [8, 8, 12], it is [8, 12].
export function traySizes(board: Board): readonly Teeth[] {
  return [...new Set(board.tray)].toSorted((first, second) => first - second);
}

// The gears that are in the tray now: the tray of the board without the gears of the placement,
// from the smallest to the largest. An empty list tells that all gears are on the board.
export function trayNow(board: Board, placement: Placement): readonly Teeth[] {
  return traySizes(board).flatMap((size) => {
    const all = board.tray.filter((teeth) => teeth === size);
    return all.slice(placement.filter((teeth) => teeth === size).length);
  });
}

// The gears that touch the gear on the peg "peg", in the order of "itemsOf". See "## Screen reader".
// An empty list tells that the gear touches no gear, or that the peg is empty.
export function touchesOf(board: Board, placement: Placement, peg: number): readonly Item[] {
  const gear = gearAt(board, placement, { type: "peg", index: peg });
  if (gear === null) return [];
  return itemsOf(board).filter((item) => {
    const other = gearAt(board, placement, item);
    return other !== null && areTouching(gear, other);
  });
}

// The first gear, in the order of "itemsOf", that a gear with "teeth" on the peg "peg" overlaps.
// "null" tells that the gear fits. The gear that is on that peg now does not count.
// It does not examine the tray.
export function overlapOf(
  board: Board,
  placement: Placement,
  peg: number,
  teeth: Teeth,
): Item | null {
  const place = board.pegs[peg];
  if (place === undefined) return null;
  const gear = { ...place, teeth };
  const overlaps = (item: Item) => {
    const other = gearAt(board, placement, item);
    return other !== null && areOverlapping(gear, other);
  };
  return (
    itemsOf(board).find(
      (item) => !isSameItem(item, { type: "peg", index: peg }) && overlaps(item),
    ) ?? null
  );
}

// The result of "Turn handle" for a placement. See "## Rules":
// - The handle gear turns clockwise.
// - A gear that touches a gear that turns also turns, in the opposite direction.
// - A gear with no path of gears that touch to the handle gear does not turn.
// - When the gears tell one gear to turn in both directions, the gears are locked, and no gear turns.
//   Only the gears with a path to the handle gear can lock it.
// It does not check that all gears of the tray are on the board.
export function turnGears(board: Board, placement: Placement): Turn {
  const items = itemsOf(board);
  const gears = items.map((item) => gearAt(board, placement, item));
  const directions = items.map((): Direction => 0);
  // The gears that turn, from the handle gear. The loop also examines each gear that it adds to the list.
  directions[0] = 1;
  const turning = [0];
  for (const from of turning) {
    const gear = gears[from] ?? null;
    const opposite: Direction = directions[from] === 1 ? -1 : 1;
    for (const [to, other] of gears.entries()) {
      if (to === from || gear === null || other === null || !areTouching(gear, other)) continue;
      // Two gears that touch and turn in the same direction lock all gears.
      if (directions[to] === directions[from]) {
        const locked = items.map((): Direction => 0);
        return turnOf(board, locked, true);
      }
      if (directions[to] === 0) turning.push(to);
      directions[to] = opposite;
    }
  }
  return turnOf(board, directions, false);
}

// The turn from the direction of each item, in the order of "itemsOf".
function turnOf(board: Board, directions: readonly Direction[], isLocked: boolean): Turn {
  const firstPeg = 1 + board.marked.length;
  return {
    isLocked,
    handle: directions[0] ?? 0,
    marked: directions.slice(1, firstPeg),
    pegs: directions.slice(firstPeg),
  };
}

// How many times a gear with "teeth" turns when the handle gear turns one time: teeth of the handle gear ÷ "teeth".
// It has no direction. For a handle gear with 12 teeth, it is 1.5 for 8 teeth and 0.75 for 16 teeth.
export function turnsOf(board: Board, teeth: Teeth): number {
  return board.handle.teeth / teeth;
}

// The hour of each mark after a turn, from 1 to 12. One item for each marked gear.
// A gear that does not turn keeps the hour of its start.
export function marksAfter(board: Board, turn: Turn): readonly number[] {
  return board.marked.map(({ mark, teeth }, index) => {
    const hours = (turn.marked[index] ?? 0) * turnsOf(board, teeth) * 12;
    // The first "%" can give a number less than 0, for an anticlockwise turn.
    const hour = (((mark + hours) % 12) + 12) % 12;
    return hour === 0 ? 12 : hour;
  });
}

// One item for each marked gear: "true" when its mark is correct after the turn.
// See "## Rules": "a mark is correct when it is at 12 o'clock. The mark of the gear with ↻ is correct only when that
// gear also turned clockwise."
export function checkMarks(board: Board, turn: Turn): readonly boolean[] {
  const marks = marksAfter(board, turn);
  return board.marked.map(
    ({ clockwise }, index) =>
      marks[index] === 12 && (clockwise !== true || turn.marked[index] === 1),
  );
}

// "true" when all marks are correct after the turn.
export function isCorrect(board: Board, turn: Turn): boolean {
  return checkMarks(board, turn).every(Boolean);
}

// "true" when each peg has a gear with the same teeth, or is empty, in the two placements.
export function isSamePlacement(first: Placement, second: Placement): boolean {
  return first.length === second.length && first.every((teeth, peg) => teeth === second[peg]);
}
