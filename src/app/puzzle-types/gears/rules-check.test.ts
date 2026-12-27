// oxlint-disable max-lines, max-lines-per-function -- a rule test file has one describe block for each group of rules
import { describe, expect, it } from "vitest";
import example from "./examples/gears-0000.json";
import { findPuzzleProblems, radiusOf, type GearsPuzzle, type Teeth } from "./puzzle";
import {
  areOverlapping,
  areTouching,
  checkMarks,
  emptyPlacement,
  gearAt,
  isCorrect,
  isSameItem,
  isSamePlacement,
  itemsOf,
  marksAfter,
  overlapOf,
  touchesOf,
  traySizes,
  trayNow,
  turnGears,
  turnsOf,
  type Board,
  type Item,
  type Placement,
} from "./rules-check";

// The example of "rules.md".
const easy = example as GearsPuzzle;

const handle: Item = { type: "handle" };
const marked = (index: number): Item => ({ type: "marked", index });
const peg = (index: number): Item => ({ type: "peg", index });

// The placement of step 5 of the example (a wrong turn) and of step 9 (the correct placement).
const step5: Placement = [null, null, 8, null, 12, null];
const step9: Placement = [null, null, 8, 12, null, null];

describe("gears radius", () => {
  // Rule: "Its radius is 10 units for 8 teeth, 15 units for 12 teeth and 20 units for 16 teeth."
  it.each([
    [8, 10],
    [12, 15],
    [16, 20],
  ] as const)("gives a gear with %i teeth a radius of %i units", (teeth, radius) => {
    expect(radiusOf(teeth)).toBe(radius);
  });
});

const gearOf = (x: number, y: number, teeth: Teeth) => ({ x, y, teeth });

describe("gears touch and overlap", () => {
  // Rule: "Two gears touch when the distance between their centres is exactly the sum of their two radii."
  it.each([
    [8, 8, 20, 0],
    [8, 8, 12, 16],
    [8, 12, 25, 0],
    [8, 12, 15, 20],
    [8, 12, 7, 24],
    [12, 12, 18, 24],
    [8, 16, 30, 0],
    [12, 16, 21, 28],
    [16, 16, 24, 32],
  ] as const)("finds that %i and %i teeth touch at (%i, %i)", (first, second, x, y) => {
    const one = gearOf(40, 40, first);
    const two = gearOf(40 + x, 40 + y, second);
    expect(areTouching(one, two)).toBe(true);
    expect(areTouching(two, one)).toBe(true);
    // Rule: "Two gears overlap when that distance is less than the sum."
    expect(areOverlapping(one, two)).toBe(false);
  });

  // Rule: "Two gears overlap when that distance is less than the sum."
  it.each([
    [24, 0],
    [15, 19],
    [0, 0],
  ])("finds that 8 and 12 teeth overlap at (%i, %i)", (x, y) => {
    expect(areOverlapping(gearOf(40, 40, 8), gearOf(40 + x, 40 + y, 12))).toBe(true);
    expect(areTouching(gearOf(40, 40, 8), gearOf(40 + x, 40 + y, 12))).toBe(false);
  });

  it.each([
    [26, 0],
    [16, 20],
    [40, 40],
  ])("finds no touch and no overlap of 8 and 12 teeth at (%i, %i)", (x, y) => {
    expect(areOverlapping(gearOf(40, 40, 8), gearOf(40 + x, 40 + y, 12))).toBe(false);
    expect(areTouching(gearOf(40, 40, 8), gearOf(40 + x, 40 + y, 12))).toBe(false);
  });
});

describe("gears items and tray", () => {
  // Rule: "Their order is the handle gear, the marked gears from 1, then the pegs from A."
  it("lists the items in order", () => {
    expect(itemsOf(easy)).toEqual([
      handle,
      marked(0),
      marked(1),
      peg(0),
      peg(1),
      peg(2),
      peg(3),
      peg(4),
      peg(5),
    ]);
  });

  // Rule: "An item is the handle gear, a marked gear or a peg."
  it.each([
    [handle, { type: "handle" }, true],
    [marked(1), marked(1), true],
    [peg(0), peg(0), true],
    [marked(0), marked(1), false],
    [marked(0), peg(0), false],
    [handle, peg(0), false],
  ] as const)("compares the items %o and %o", (first, second, same) => {
    expect(isSameItem(first, second)).toBe(same);
  });

  it("gives the gear of each item", () => {
    expect(gearAt(easy, step5, handle)).toMatchObject({ x: 65, y: 55, teeth: 8 });
    expect(gearAt(easy, step5, marked(1))).toMatchObject({ x: 22, y: 54, teeth: 16 });
    expect(gearAt(easy, step5, peg(4))).toMatchObject({ x: 50, y: 75, teeth: 12 });
    expect(gearAt(easy, step5, peg(0))).toBeNull();
  });

  // Rule: "At the start, no item is selected, and all gears of the tray are in the tray."
  it("starts with each peg empty", () => {
    expect(emptyPlacement(easy)).toEqual([null, null, null, null, null, null]);
    expect(trayNow(easy, emptyPlacement(easy))).toEqual([8, 12]);
  });

  // Rule: "there is a key for each size of gear in the tray, from the smallest to the largest."
  it("gives each size of the tray one time", () => {
    expect(traySizes({ ...easy, tray: [8, 8, 12] })).toEqual([8, 12]);
    expect(traySizes({ ...easy, tray: [12, 12] })).toEqual([12]);
  });

  // Rule: "A gear of that size goes from the tray on the peg."
  it.each([
    [
      [null, 8, null, null, null, null],
      [8, 12],
    ],
    [[12, null, null, null, null, 8], [8]],
    [[8, 12, null, null, 8, null], []],
  ] as const)("takes the gears of %o out of the tray", (placement, rest) => {
    expect(trayNow({ ...easy, tray: [8, 8, 12] }, placement)).toEqual(rest);
  });

  // Rule: "A swap of two gears with the same teeth gives the same placement."
  it.each([
    [step5, [null, null, 8, null, 12, null], true],
    [step5, step9, false],
    [step9, [null, null, 12, 8, null, null], false],
    [step9, [null, null, 8, null, null, null], false],
  ] as const)("compares the placements %o and %o", (first, second, same) => {
    expect(isSamePlacement(first, second)).toBe(same);
  });
});

describe("gears touches of a peg", () => {
  // A 16-tooth gear on peg B. Five 8-tooth gears touch it: each distance is 20 + 10 = 30.
  const star: Board = {
    handle: { x: 80, y: 50, teeth: 8 },
    marked: [
      { x: 32, y: 26, teeth: 8, mark: 3 },
      { x: 68, y: 26, teeth: 8, mark: 3 },
    ],
    pegs: [
      { x: 20, y: 50 },
      { x: 50, y: 50 },
      { x: 50, y: 80 },
    ],
    tray: [8, 8, 16],
  };

  // Rule: "The status names the gears that touch in this order: the handle gear, the marked gears from 1, then the
  // gears on the pegs from A"
  it("gives the gears that touch in the order of the items", () => {
    expect(touchesOf(star, [8, 16, 8], 1)).toEqual([handle, marked(0), marked(1), peg(0), peg(2)]);
  });

  it("does not count an empty peg", () => {
    expect(touchesOf(star, [null, 16, 8], 1)).toEqual([handle, marked(0), marked(1), peg(2)]);
  });

  it("gives an empty list for an empty peg", () => {
    expect(touchesOf(star, [8, null, 8], 1)).toEqual([]);
  });

  // Rule: "A gear that touches no gear can go on a peg."
  it("gives an empty list for a gear that touches no gear", () => {
    expect(touchesOf(easy, [null, 8, null, null, null, null], 1)).toEqual([]);
  });

  // Rule (example, step 8): "It touches the handle gear and the 8-tooth gear on peg C."
  it("gives the touches of the example", () => {
    expect(touchesOf(easy, step9, 3)).toEqual([handle, peg(2)]);
    expect(touchesOf(easy, step5, 2)).toEqual([marked(0), marked(1)]);
    expect(touchesOf(easy, step5, 4)).toEqual([handle, marked(1)]);
  });
});

describe("gears overlap on a peg", () => {
  const empty: Placement = [null, null, null, null, null, null];

  // Rule: "A gear that overlaps a different gear does not fit" and "the status names the first one".
  it.each([
    [0, 12, marked(0)],
    [2, 12, marked(0)],
    [4, 16, handle],
    [5, 12, handle],
  ] as const)("finds on peg %i the first gear that %i teeth overlap", (index, teeth, item) => {
    expect(overlapOf(easy, empty, index, teeth)).toEqual(item);
  });

  // Peg A and peg B are 15 units apart. A 12-tooth gear on peg A overlaps marked gear 1 and the gear on peg B.
  it("names a marked gear before a gear on a peg", () => {
    expect(overlapOf(easy, [null, 8, null, null, null, null], 0, 12)).toEqual(marked(0));
  });

  it("finds a gear on a different peg", () => {
    expect(overlapOf(easy, [null, 8, null, null, null, null], 3, 12)).toEqual(peg(1));
  });

  // Rule: "A gear that touches no gear can go on a peg." A gear that only touches a gear also fits.
  it.each([
    [0, 8],
    [1, 16],
    [3, 12],
  ] as const)("lets the gear fit on peg %i with %i teeth", (index, teeth) => {
    expect(overlapOf(easy, empty, index, teeth)).toBeNull();
  });

  // Rule: "For a replacement, the gear that is on the peg now does not count as a gear that overlaps."
  it("does not count the gear that is on the peg now", () => {
    expect(overlapOf(easy, [null, null, null, null, 8, null], 4, 12)).toBeNull();
  });
});

describe("gears turn", () => {
  // Rule: "The handle gear turns one full turn clockwise." and "A gear that touches a gear that turns also turns,
  // in the opposite direction."
  it("turns the gears of step 5 of the example", () => {
    expect(turnGears(easy, step5)).toEqual({
      isLocked: false,
      handle: 1,
      marked: [1, 1],
      pegs: [0, 0, -1, 0, -1, 0],
    });
  });

  it("turns the gears of step 9 of the example", () => {
    expect(turnGears(easy, step9)).toEqual({
      isLocked: false,
      handle: 1,
      marked: [-1, -1],
      pegs: [0, 0, 1, -1, 0, 0],
    });
  });

  // Four 8-tooth gears in a row: the handle gear, peg A, peg B and marked gear 1.
  const row: Board = {
    handle: { x: 10, y: 20, teeth: 8 },
    marked: [{ x: 70, y: 20, teeth: 8, mark: 3 }],
    pegs: [
      { x: 30, y: 20 },
      { x: 50, y: 20 },
    ],
    tray: [8, 8],
  };

  it("changes the direction at each gear of a row", () => {
    expect(turnGears(row, [8, 8])).toMatchObject({ handle: 1, pegs: [-1, 1], marked: [-1] });
  });

  // Rule: "A gear with no path of gears that touch to the handle gear does not turn."
  it("does not turn a gear with no path to the handle gear", () => {
    expect(turnGears(row, [8, null])).toMatchObject({ handle: 1, pegs: [-1, 0], marked: [0] });
    expect(turnGears(row, [null, 8])).toMatchObject({ handle: 1, pegs: [0, 0], marked: [0] });
  });

  // Rule: "this occurs when the handle gear and two other gears all touch each other."
  it("locks when the handle gear and two marked gears all touch each other", () => {
    const board: Board = {
      handle: { x: 20, y: 40, teeth: 8 },
      marked: [
        { x: 40, y: 25, teeth: 12, mark: 3 },
        { x: 40, y: 55, teeth: 12, mark: 3 },
      ],
      pegs: [{ x: 80, y: 80 }],
      tray: [8],
    };
    expect(turnGears(board, [null])).toEqual({
      isLocked: true,
      handle: 0,
      marked: [0, 0],
      pegs: [0],
    });
  });

  const triangle: Board = {
    handle: { x: 20, y: 40, teeth: 8 },
    marked: [{ x: 90, y: 90, teeth: 8, mark: 3 }],
    pegs: [
      { x: 40, y: 25 },
      { x: 40, y: 55 },
    ],
    tray: [12, 12],
  };

  // Rule: "When the gears tell one gear to turn in both directions, the gears are locked, and no gear turns."
  it("locks when the handle gear and two gears on pegs all touch each other", () => {
    expect(turnGears(triangle, [12, 12])).toEqual({
      isLocked: true,
      handle: 0,
      marked: [0],
      pegs: [0, 0],
    });
  });

  it("does not lock before the ring closes", () => {
    expect(turnGears(triangle, [12, null])).toMatchObject({ isLocked: false, pegs: [-1, 0] });
  });

  // Rule: "Only the gears with a path to the handle gear can lock it." This ring has a path through marked gear 1.
  it("locks for a ring that does not contain the handle gear but has a path to it", () => {
    const board: Board = {
      handle: { x: 20, y: 40, teeth: 8 },
      marked: [{ x: 40, y: 40, teeth: 8, mark: 3 }],
      pegs: [
        { x: 60, y: 25 },
        { x: 60, y: 55 },
      ],
      tray: [12, 12],
    };
    expect(turnGears(board, [12, 12])).toEqual({
      isLocked: true,
      handle: 0,
      marked: [0],
      pegs: [0, 0],
    });
  });

  // Rule: "Only the gears with a path to the handle gear can lock it."
  it("does not lock for a ring with no path to the handle gear", () => {
    const board: Board = {
      handle: { x: 90, y: 90, teeth: 8 },
      marked: [
        { x: 10, y: 30, teeth: 8, mark: 3 },
        { x: 30, y: 15, teeth: 12, mark: 3 },
        { x: 30, y: 45, teeth: 12, mark: 3 },
      ],
      pegs: [{ x: 70, y: 90 }],
      tray: [8],
    };
    expect(turnGears(board, [8])).toEqual({
      isLocked: false,
      handle: 1,
      marked: [0, 0, 0],
      pegs: [-1],
    });
  });

  // A ring of four gears tells each gear only one direction.
  it("does not lock a ring of four gears", () => {
    const board: Board = {
      handle: { x: 20, y: 20, teeth: 8 },
      marked: [{ x: 40, y: 40, teeth: 8, mark: 3 }],
      pegs: [
        { x: 40, y: 20 },
        { x: 20, y: 40 },
      ],
      tray: [8, 8],
    };
    expect(turnGears(board, [8, 8])).toEqual({
      isLocked: false,
      handle: 1,
      marked: [1],
      pegs: [-1, -1],
    });
  });
});

describe("gears turn count", () => {
  // Rule: "A gear turns (teeth of the handle gear ÷ its own teeth) times."
  it.each([
    [8, 8, 1],
    [8, 12, 2 / 3],
    [8, 16, 0.5],
    [12, 8, 1.5],
    [12, 12, 1],
    [12, 16, 0.75],
    [16, 8, 2],
    [16, 12, 4 / 3],
    [16, 16, 1],
  ] as const)("with a handle gear of %i teeth, turns %i teeth %d times", (own, teeth, turns) => {
    const board: Board = { ...easy, handle: { ...easy.handle, teeth: own } };
    expect(turnsOf(board, teeth)).toBeCloseTo(turns);
  });
});

// The handle gear has 8 teeth. Each marked gear touches it, thus each one turns anticlockwise.
const near: Board = {
  handle: { x: 50, y: 50, teeth: 8 },
  marked: [
    { x: 50, y: 25, teeth: 12, mark: 8 },
    { x: 80, y: 50, teeth: 16, mark: 6 },
    { x: 30, y: 50, teeth: 8, mark: 5 },
  ],
  pegs: [],
  tray: [],
};

// A marked gear that touches the handle gear with 12 teeth.
function byTwelve(teeth: 8 | 16, mark: number): Board {
  const x = teeth === 8 ? 45 : 55;
  return {
    handle: { x: 20, y: 50, teeth: 12 },
    marked: [{ x, y: 50, teeth, mark }],
    pegs: [],
    tray: [],
  };
}

// An 8-tooth gear on peg A is between the handle gear and the marked gear. The marked gear turns clockwise.
function withIdler(teeth: 12 | 16, mark: number, clockwise?: boolean): Board {
  const x = teeth === 12 ? 55 : 60;
  return {
    handle: { x: 10, y: 50, teeth: 8 },
    marked: [{ x, y: 50, teeth, mark, ...(clockwise === undefined ? {} : { clockwise }) }],
    pegs: [{ x: 30, y: 50 }],
    tray: [8],
  };
}

// The ↻ gear with 16 teeth that touches the handle gear. It turns anticlockwise.
const wrongWay: Board = {
  handle: { x: 10, y: 50, teeth: 8 },
  marked: [{ x: 40, y: 50, teeth: 16, mark: 6, clockwise: true }],
  pegs: [],
  tray: [],
};

describe("gears marks", () => {
  // Rule: "With 8, 12 and 16 teeth, each mark stops at a full hour." A full turn keeps the hour.
  it("moves each mark by the turns of its gear", () => {
    expect(marksAfter(near, turnGears(near, []))).toEqual([12, 12, 5]);
  });

  it.each([
    ["12 teeth from 4 o'clock", { ...near, marked: [{ x: 50, y: 25, teeth: 12, mark: 4 }] }, [], 8],
    ["8 teeth from 8 o'clock", byTwelve(8, 8), [], 2],
    ["8 teeth from 6 o'clock", byTwelve(8, 6), [], 12],
    ["16 teeth from 9 o'clock", byTwelve(16, 9), [], 12],
    ["16 teeth from 3 o'clock", byTwelve(16, 3), [], 6],
    ["a clockwise turn from 4 o'clock", withIdler(12, 4), [8], 12],
  ] as const)("moves the mark of %s", (_name, board, placement, hour) => {
    expect(marksAfter(board, turnGears(board, placement))).toEqual([hour]);
  });

  // Rule: "A gear with no path of gears that touch to the handle gear does not turn."
  it("keeps the mark of a gear that does not turn", () => {
    const board = withIdler(12, 4);
    expect(marksAfter(board, turnGears(board, [null]))).toEqual([4]);
  });

  // Rule: "After the turn, a mark is correct when it is at 12 o'clock."
  it("tells which marks are correct", () => {
    const turn = turnGears(near, []);
    expect(checkMarks(near, turn)).toEqual([true, true, false]);
    expect(isCorrect(near, turn)).toBe(false);
  });

  // Rule: "When all marks are correct, the puzzle is solved."
  it("is correct when each mark is at 12 o'clock", () => {
    const board: Board = { ...near, marked: near.marked.slice(0, 2) };
    expect(isCorrect(board, turnGears(board, []))).toBe(true);
  });

  // Rule: "The mark of the gear with ↻ is correct only when that gear also turned clockwise."
  it("refuses the ↻ gear at 12 o'clock after an anticlockwise turn", () => {
    const turn = turnGears(wrongWay, []);
    expect(marksAfter(wrongWay, turn)).toEqual([12]);
    expect(checkMarks(wrongWay, turn)).toEqual([false]);
    expect(isCorrect(wrongWay, turn)).toBe(false);
  });

  it("accepts the ↻ gear at 12 o'clock after a clockwise turn", () => {
    const board = withIdler(16, 6, true);
    const turn = turnGears(board, [8]);
    expect(marksAfter(board, turn)).toEqual([12]);
    expect(checkMarks(board, turn)).toEqual([true]);
  });

  it("refuses the ↻ gear after a clockwise turn that does not end at 12 o'clock", () => {
    const board = withIdler(16, 4, true);
    expect(checkMarks(board, turnGears(board, [8]))).toEqual([false]);
  });
});

// This function gives a copy of the example with a change to one item of a list.
function withMarked(index: number, change: object): GearsPuzzle {
  const list = easy.marked.map((gear, at) => (at === index ? { ...gear, ...change } : gear));
  return { ...easy, marked: list };
}

function withPeg(index: number, x: number, y: number): GearsPuzzle {
  return { ...easy, pegs: easy.pegs.map((point, at) => (at === index ? { x, y } : point)) };
}

function withHandle(change: object): GearsPuzzle {
  return { ...easy, handle: { ...easy.handle, ...change } };
}

function swapped<Value>(list: readonly Value[], first: number, second: number): Value[] {
  return list.map((item, at) => {
    if (at === first) return list[second] as Value;
    return at === second ? (list[first] as Value) : item;
  });
}

// A medium and a hard puzzle that have no problem from "findPuzzleProblems". They have no correct placement, thus
// only the data check without a search uses them. A 16-tooth gear in place of a 12-tooth gear has room too.
const medium: GearsPuzzle = {
  ...easy,
  id: "gears-medium-1",
  difficulty: "medium",
  handle: { x: 20, y: 20, teeth: 8 },
  marked: [
    { x: 80, y: 20, teeth: 12, mark: 3 },
    { x: 20, y: 80, teeth: 12, mark: 6 },
    { x: 80, y: 80, teeth: 12, mark: 9 },
  ],
  pegs: [
    { x: 42, y: 24 },
    { x: 30, y: 40 },
    { x: 47, y: 41 },
    { x: 22, y: 53 },
    { x: 80, y: 53 },
    { x: 44, y: 58 },
    { x: 56, y: 67 },
  ],
  tray: [8, 8, 12],
};

const hard: GearsPuzzle = {
  ...easy,
  id: "gears-hard-1",
  difficulty: "hard",
  handle: { x: 20, y: 20, teeth: 8 },
  marked: [
    { x: 90, y: 20, teeth: 12, mark: 3 },
    { x: 20, y: 90, teeth: 12, mark: 6, clockwise: true },
    { x: 90, y: 90, teeth: 12, mark: 9 },
  ],
  pegs: [
    { x: 58, y: 20 },
    { x: 45, y: 32 },
    { x: 53, y: 47 },
    { x: 90, y: 50 },
    { x: 26, y: 52 },
    { x: 77, y: 60 },
    { x: 70, y: 75 },
    { x: 47, y: 90 },
    { x: 65, y: 90 },
  ],
  tray: [8, 8, 12, 12],
};

function mediumHandle(x: number, y: number): GearsPuzzle {
  return { ...medium, handle: { x, y, teeth: 8 } };
}

function hardClockwise(values: readonly boolean[]): GearsPuzzle {
  const list = hard.marked.map(({ x, y, teeth, mark }, at) => ({
    x,
    y,
    teeth,
    mark,
    clockwise: values[at] === true,
  }));
  return { ...hard, marked: list };
}

const mediumClockwise: GearsPuzzle = {
  ...medium,
  marked: [
    { x: 80, y: 20, teeth: 12, mark: 3, clockwise: true },
    { x: 20, y: 80, teeth: 12, mark: 6 },
    { x: 80, y: 80, teeth: 12, mark: 9 },
  ],
};

describe("gears data check of good puzzles", () => {
  it.each([
    ["the example", easy],
    ["a medium puzzle", medium],
    ["a hard puzzle", hard],
    ["a mark at 1 o'clock", withMarked(0, { mark: 1 })],
    ["a mark at 11 o'clock", withMarked(0, { mark: 11 })],
    // The handle gear reaches the right edge: 80 + 10 = 90.
    ["a handle gear that reaches the edge", withHandle({ x: 80 })],
    // The 12-tooth gear on peg F reaches the right edge: 75 + 15 = 90.
    ["a tray gear that reaches the edge", withPeg(5, 75, 75)],
    // Peg A and peg B are 27 units apart. 8 teeth and 12 teeth need 25, thus the gap is 2 units.
    ["a gap of 2 units", withPeg(1, 72, 15)],
  ])("accepts %s", (_name, puzzle) => {
    expect(findPuzzleProblems(puzzle)).toEqual([]);
  });
});

describe("gears data check of bad puzzles", () => {
  // Rule: "The number of pegs, of gears in the tray or of marked gears is not the number of its level."
  it.each([
    ["5 pegs", { ...easy, pegs: easy.pegs.slice(0, 5) }],
    ["1 gear in the tray", { ...easy, tray: [8] }],
    ["3 gears in the tray", { ...easy, tray: [8, 8, 12] }],
    ["1 marked gear", { ...easy, marked: easy.marked.slice(1) }],
  ] satisfies [string, GearsPuzzle][])("refuses %s", (_name, puzzle) => {
    expect(findPuzzleProblems(puzzle)).not.toEqual([]);
  });

  // Rule: "A gear does not have 8, 12 or 16 teeth, or the tray of a medium or a hard puzzle has a 16-tooth gear."
  it.each([
    ["a handle gear with 10 teeth", withHandle({ teeth: 10 })],
    ["a marked gear with 10 teeth", withMarked(0, { teeth: 10 })],
    ["a tray gear with 10 teeth", { ...easy, tray: [8, 10 as Teeth] }],
    ["a 16-tooth gear in a medium tray", { ...medium, tray: [8, 8, 16] }],
    ["a 16-tooth gear in a hard tray", { ...hard, tray: [8, 8, 12, 16] }],
  ] satisfies [string, GearsPuzzle][])("refuses %s", (_name, puzzle) => {
    expect(findPuzzleProblems(puzzle)).not.toEqual([]);
  });

  // Rule: "`x` or `y` is not a whole number, or `mark` is not a whole number from 1 to 11."
  it.each([
    ["a peg x of 62.5", withPeg(1, 62.5, 15)],
    ["a peg y of 15.5", withPeg(1, 72, 15.5)],
    ["a handle x of 75.5", withHandle({ x: 75.5 })],
    ["a mark of 0", withMarked(0, { mark: 0 })],
    ["a mark of 12", withMarked(0, { mark: 12 })],
    ["a mark of 1.5", withMarked(0, { mark: 1.5 })],
  ])("refuses %s", (_name, puzzle) => {
    expect(findPuzzleProblems(puzzle)).not.toEqual([]);
  });

  // Rule: "Hard does not have exactly one marked gear with `clockwise: true`, or an easy or a medium puzzle has one."
  it.each([
    ["an easy puzzle with ↻", withMarked(0, { clockwise: true })],
    ["a medium puzzle with ↻", mediumClockwise],
    ["a hard puzzle with no ↻", hardClockwise([false, false, false])],
    ["a hard puzzle with two ↻", hardClockwise([true, true, false])],
  ])("refuses %s", (_name, puzzle) => {
    expect(findPuzzleProblems(puzzle)).not.toEqual([]);
  });

  // Rule: "The marked gears, the pegs or the gears of the tray are not in their order."
  it.each([
    ["marked gears from the bottom to the top", { ...easy, marked: swapped(easy.marked, 0, 1) }],
    ["pegs from the bottom to the top", { ...easy, pegs: swapped(easy.pegs, 0, 2) }],
    ["pegs from the right to the left", { ...easy, pegs: swapped(easy.pegs, 4, 5) }],
    ["a tray from the largest to the smallest", { ...easy, tray: swapped(easy.tray, 0, 1) }],
  ])("refuses %s", (_name, puzzle) => {
    expect(findPuzzleProblems(puzzle)).not.toEqual([]);
  });

  // Rules: "The handle gear or a marked gear goes over the edge of the board." and "The largest gear of the tray goes
  // over the edge of the board on a peg."
  it.each([
    ["a handle gear over the edge", withHandle({ x: 81, y: 53 })],
    ["a marked gear over the edge", withMarked(0, { y: 4 })],
    // An 8-tooth gear fits at x = 77, but a 12-tooth gear goes over the edge: 77 + 15 = 92.
    ["a largest tray gear over the edge", withPeg(1, 77, 17)],
  ])("refuses %s", (_name, puzzle) => {
    expect(findPuzzleProblems(puzzle)).not.toEqual([]);
  });

  // Rules: "Two of the handle gear and the marked gears touch or overlap.", "On a peg, the smallest gear of the tray
  // overlaps the handle gear or a marked gear." and "Two pegs are less than 15 units apart."
  it.each([
    // The distance to marked gear 3 is exactly 25.
    ["two fixed gears that touch", mediumHandle(56, 87)],
    // The distance to marked gear 2 is less than 25.
    ["two fixed gears that overlap", mediumHandle(10, 72)],
    ["a smallest tray gear that overlaps a fixed gear", withPeg(1, 30, 16)],
    ["two pegs 12 units apart", withPeg(0, 48, 15)],
  ])("refuses %s", (_name, puzzle) => {
    expect(findPuzzleProblems(puzzle)).not.toEqual([]);
  });

  // Rule: "Two gears look as if they touch, but they do not." The difference is less than 2 units. "The distance can
  // be more or less than the sum."
  it.each([
    // The distance to marked gear 2 is 26, and the sum of the radii is 25.
    ["between two fixed gears", mediumHandle(56, 90)],
    // Peg C to marked gear 2 is 31.9 units, and 8 and 16 teeth need 30.
    ["between a peg and a fixed gear", withPeg(2, 43, 30)],
    // Peg B to peg C is 25.8 units, and 8 and 12 teeth need 25.
    ["between two pegs", withPeg(1, 61, 15)],
  ])("refuses a small gap %s", (_name, puzzle) => {
    expect(findPuzzleProblems(puzzle)).not.toEqual([]);
  });

  // Rule: "The distance can be more or less than the sum." Gears on two pegs can overlap, thus only this rule refuses
  // the board. Peg A to peg B is 24 units, and 8 and 12 teeth need 25. The overlap is 1 unit.
  it("refuses a small overlap between two pegs", () => {
    expect(findPuzzleProblems(withPeg(1, 69, 15))).not.toEqual([]);
  });
});
