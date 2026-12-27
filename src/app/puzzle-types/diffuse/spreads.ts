import { positionOf } from "../../../shared/grid";
import { allColours, isRedLate, type Board, type Colour, type Placement } from "./rules-check";

// The fast spread of Diffuse. "spreadDrops" in "rules-check.ts" is the plain spread of one placement, for the game.
// The search and the generator need the end of the spread of each placement: up to about 80,000 on hard.
// This file calculates all of them in some milliseconds. "generator.test.ts" checks that the two spreads agree.

// ---------- Sets of hexagons ----------

// A set of hexagons is two 32-bit numbers. Each row has 8 bits, and column c is bit c of the row.
// "low" has rows 0 to 3, and "high" has rows 4 to 7. One step on these numbers is one step for each hexagon.
// The largest board has 7 hexagons in a row, thus bit 7 of each row is never a hexagon.
type Hexagons = { readonly low: number; readonly high: number };

const noHexagons: Hexagons = { low: 0, high: 0 };

function setOf(size: number, index: number): Hexagons {
  const { row, column } = positionOf(index, size);
  const bit = 1 << ((row % 4) * 8 + column);
  return row < 4 ? { low: bit, high: 0 } : { low: 0, high: bit };
}

// The hexagons that are in one of the sets or in the two sets.
function union(first: Hexagons, second: Hexagons): Hexagons {
  return { low: first.low | second.low, high: first.high | second.high };
}

// The hexagons that are in the two sets.
function common(first: Hexagons, second: Hexagons): Hexagons {
  return { low: first.low & second.low, high: first.high & second.high };
}

// The hexagons of "first" that are not in "second".
function without(first: Hexagons, second: Hexagons): Hexagons {
  return { low: first.low & ~second.low, high: first.high & ~second.high };
}

function isEmpty(set: Hexagons): boolean {
  return (set.low | set.high) === 0;
}

// The bits of rows 0, 2, 4 and 6, and of rows 1, 3, 5 and 7.
const evenRows = 0x00_ff_00_ff;
const oddRows = 0xff_00_ff_00;

// For each hexagon, the two columns that are next to it in the rows above and below. See "neighboursOf"
// in "rules-check.ts": columns c − 1 and c for an even row, and columns c and c + 1 for an odd row.
function nearColumns(rows: number): number {
  return rows | ((rows & evenRows) >>> 1) | ((rows & oddRows) << 1);
}

// The hexagons next to a set. The result also has bits that are not hexagons, and hexagons of the set.
// "common" with the empty hexagons of the board removes them.
function nextTo({ low, high }: Hexagons): Hexagons {
  const nearLow = nearColumns(low);
  const nearHigh = nearColumns(high);
  return {
    low: (low << 1) | (low >>> 1) | (nearLow << 8) | (nearLow >>> 8) | (nearHigh << 24),
    high: (high << 1) | (high >>> 1) | (nearHigh << 8) | (nearHigh >>> 8) | (nearLow >>> 24),
  };
}

// ---------- One spread ----------

// The drops of a placement by colour. "late" is the late drop, or no hexagon. The late drop is in its colour too.
type DropSets = { readonly red: Hexagons; readonly blue: Hexagons; readonly late: Hexagons };

// The hexagons of each colour at the end of a spread, without the hexagons of the drops.
// A drop cannot be on a mark, thus the search does not need the hexagons of the drops.
type End = Readonly<Record<Colour, Hexagons>>;

// The end of the spread of one placement. "open" is each hexagon with no wall.
function endOf(open: Hexagons, drops: DropSets): End {
  let empty = without(open, union(drops.red, drops.blue));
  let red = noHexagons;
  let blue = noHexagons;
  let purple = noHexagons;
  // The hexagons that spread in this turn: the hexagons that took their colour in the turn before.
  // An older hexagon has no empty hexagon next to it. The late drop spreads only from turn 2.
  let redNow = without(drops.red, drops.late);
  let blueNow = without(drops.blue, drops.late);
  for (let turn = 1; ; turn += 1) {
    if (turn === 2) {
      redNow = union(redNow, common(drops.red, drops.late));
      blueNow = union(blueNow, common(drops.blue, drops.late));
    }
    const nextToRed = common(nextTo(redNow), empty);
    const nextToBlue = common(nextTo(blueNow), empty);
    const taken = union(nextToRed, nextToBlue);
    if (turn > 1 && isEmpty(taken)) return { red, blue, purple };
    redNow = without(nextToRed, nextToBlue);
    blueNow = without(nextToBlue, nextToRed);
    red = union(red, redNow);
    blue = union(blue, blueNow);
    purple = union(purple, common(nextToRed, nextToBlue));
    empty = without(empty, taken);
  }
}

// ---------- The spreads of all placements ----------

// The end of the spread of each possible placement of the drops of a board. The placements have numbers from 0.
export type Spreads = {
  readonly count: number;
  // "dropSize" numbers for each placement: the index of the hexagon of "red1", "red2" and "blue".
  // "red2" has the index "noIndex" on a board with one red drop.
  readonly drops: Uint8Array;
  // "endSize" numbers for each placement: "low" and "high" of the red, the blue and the purple hexagons of its end.
  // The order of the colours is the order of "allColours" in "rules-check.ts". "markOf" uses it.
  readonly ends: Int32Array;
};

const dropSize = 3;
const endSize = 6;
const noIndex = 255;

// A hexagon that can hold a drop.
type Spot = Hexagons & { readonly index: number };

// The spreads of all placements of the board. Each drop is on its own hexagon, with no wall and no mark.
// Two red drops that are both not late give one placement, not two. "red1" then has the smaller index.
export function spreadAll(board: Board): Spreads {
  const { size, walls, marks, late } = board;
  const spots = walls.map((_, index): Spot => ({ index, ...setOf(size, index) }));
  const openSpots = spots.filter(({ index }) => walls[index] !== true);
  const open = openSpots.reduce<Hexagons>((all, spot) => union(all, spot), noHexagons);
  const free = openSpots.filter(({ index }) => (marks[index] ?? null) === null);
  const noSpot: Spot = { index: noIndex, ...noHexagons };
  const secondReds = board.drops.includes("red2") ? free : [noSpot];
  const isInOrder = !isRedLate(board);

  const most = free.length * free.length * secondReds.length;
  const drops = new Uint8Array(most * dropSize);
  const ends = new Int32Array(most * endSize);
  let count = 0;
  for (const red1 of free) {
    for (const red2 of secondReds) {
      if (red2 === red1 || (isInOrder && red2.index < red1.index)) continue;
      const red = union(red1, red2);
      for (const blue of free) {
        if (blue === red1 || blue === red2) continue;
        const lateSpot = late === null ? noSpot : { red1, red2, blue }[late];
        const end = endOf(open, { red, blue, late: lateSpot });
        drops[count * dropSize] = red1.index;
        drops[count * dropSize + 1] = red2.index;
        drops[count * dropSize + 2] = blue.index;
        ends[count * endSize] = end.red.low;
        ends[count * endSize + 1] = end.red.high;
        ends[count * endSize + 2] = end.blue.low;
        ends[count * endSize + 3] = end.blue.high;
        ends[count * endSize + 4] = end.purple.low;
        ends[count * endSize + 5] = end.purple.high;
        count += 1;
      }
    }
  }
  return { count, drops, ends };
}

// The placement with a number, as the game uses it.
export function placementAt(spreads: Spreads, number: number): Placement {
  const at = number * dropSize;
  const [red1 = noIndex, red2 = noIndex, blue = noIndex] = spreads.drops.subarray(
    at,
    at + dropSize,
  );
  return red2 === noIndex ? { red1, blue } : { red1, red2, blue };
}

// ---------- The marks ----------

// A mark on a hexagon, and the place of its hexagon and its colour in "ends": the number and the bit in this number.
export type Mark = {
  readonly index: number;
  readonly colour: Colour;
  readonly offset: number;
  readonly bit: number;
};

export function markOf(size: number, index: number, colour: Colour): Mark {
  const { low, high } = setOf(size, index);
  const offset = allColours.indexOf(colour) * 2 + (low === 0 ? 1 : 0);
  return { index, colour, offset, bit: low | high };
}

// "true" when the hexagon of the mark has the colour of the mark at the end of the spread of a placement.
export function isMatch(spreads: Spreads, number: number, mark: Mark): boolean {
  return ((spreads.ends[number * endSize + mark.offset] ?? 0) & mark.bit) !== 0;
}
