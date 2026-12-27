// oxlint-disable max-lines-per-function -- a rule test file has one describe block for each group of rules
import { describe, expect, it } from "vitest";
import example from "./examples/gears-0000.json";
import { initialState, isSolved, scoreOf, transition, type GameEvent } from "./machine";
import { findPuzzleProblems, type GearsPuzzle, type Teeth } from "./puzzle";
import type { Placement } from "./rules-check";
import { countWays, findSolutionProblems, findSolutions, solve } from "./solver";

// The example of "rules.md".
const easy = example as GearsPuzzle;

// A medium puzzle with one correct placement and 3 placements that turn all marked gears.
const medium: GearsPuzzle = {
  ...easy,
  id: "gears-medium-1",
  difficulty: "medium",
  handle: { x: 80, y: 35, teeth: 8 },
  marked: [
    { x: 56, y: 22, teeth: 12, mark: 4 },
    { x: 36, y: 62, teeth: 12, mark: 8 },
    { x: 67, y: 79, teeth: 12, mark: 8 },
  ],
  pegs: [
    { x: 80, y: 15 },
    { x: 24, y: 25 },
    { x: 36, y: 37 },
    { x: 16, y: 47 },
    { x: 60, y: 55 },
    { x: 80, y: 55 },
    { x: 12, y: 69 },
  ],
  tray: [8, 8, 8],
};

// A medium puzzle with one correct placement, but only 2 placements turn all marked gears.
const mediumFewWays: GearsPuzzle = {
  ...medium,
  handle: { x: 79, y: 69, teeth: 8 },
  marked: [
    { x: 79, y: 24, teeth: 12, mark: 4 },
    { x: 52, y: 45, teeth: 12, mark: 4 },
    { x: 27, y: 70, teeth: 12, mark: 8 },
  ],
  pegs: [
    { x: 47, y: 15 },
    { x: 27, y: 45 },
    { x: 79, y: 49 },
    { x: 59, y: 69 },
    { x: 47, y: 85 },
    { x: 67, y: 85 },
    { x: 12, y: 90 },
  ],
};

// A hard puzzle with one correct placement. Without ↻, it has two or more.
const hard: GearsPuzzle = {
  ...easy,
  id: "gears-hard-1",
  difficulty: "hard",
  handle: { x: 81, y: 19, teeth: 12 },
  marked: [
    { x: 30, y: 25, teeth: 16, mark: 9 },
    { x: 36, y: 67, teeth: 16, mark: 9 },
    { x: 82, y: 79, teeth: 8, mark: 6, clockwise: true },
  ],
  pegs: [
    { x: 54, y: 43 },
    { x: 74, y: 43 },
    { x: 94, y: 43 },
    { x: 12, y: 49 },
    { x: 94, y: 63 },
    { x: 66, y: 67 },
    { x: 18, y: 91 },
    { x: 55, y: 95 },
    { x: 94, y: 95 },
  ],
  tray: [8, 8, 8, 8],
};

// A hard puzzle that has only one correct placement also without ↻.
const hardNoNeed: GearsPuzzle = {
  ...hard,
  handle: { x: 86, y: 66, teeth: 12 },
  marked: [
    { x: 23, y: 28, teeth: 16, mark: 3 },
    { x: 41, y: 86, teeth: 16, mark: 3, clockwise: true },
    { x: 87, y: 98, teeth: 8, mark: 6 },
  ],
  pegs: [
    { x: 59, y: 10 },
    { x: 92, y: 29 },
    { x: 59, y: 30 },
    { x: 77, y: 30 },
    { x: 47, y: 46 },
    { x: 71, y: 46 },
    { x: 23, y: 58 },
    { x: 59, y: 62 },
    { x: 71, y: 86 },
  ],
};

// An easy puzzle with two correct placements.
const two: GearsPuzzle = {
  ...easy,
  handle: { x: 27, y: 46, teeth: 12 },
  marked: [
    { x: 52, y: 26, teeth: 8, mark: 6 },
    { x: 72, y: 66, teeth: 8, mark: 6 },
  ],
  pegs: [
    { x: 25, y: 17 },
    { x: 12, y: 26 },
    { x: 52, y: 46 },
    { x: 72, y: 46 },
    { x: 52, y: 66 },
    { x: 20, y: 75 },
  ],
  tray: [8, 8],
};

// An easy puzzle with one correct placement, but no other placement turns all marked gears.
const oneWay: GearsPuzzle = {
  ...easy,
  handle: { x: 68, y: 25, teeth: 12 },
  marked: [
    { x: 24, y: 18, teeth: 8, mark: 6 },
    { x: 20, y: 56, teeth: 16, mark: 9 },
  ],
  pegs: [
    { x: 44, y: 18 },
    { x: 44, y: 38 },
    { x: 67, y: 59 },
    { x: 51, y: 71 },
    { x: 73, y: 73 },
    { x: 38, y: 80 },
  ],
  tray: [8, 8],
};

// The mark of gear 1 starts at 1 o'clock. A turn of 8 hours never ends at 12 o'clock.
const none: GearsPuzzle = {
  ...easy,
  marked: easy.marked.map((gear, index) => (index === 0 ? { ...gear, mark: 1 } : gear)),
};

// A gear on peg A locks the gears. A gear on peg B solves the puzzle.
const lockable: GearsPuzzle = {
  ...easy,
  handle: { x: 20, y: 40, teeth: 8 },
  marked: [{ x: 40, y: 25, teeth: 12, mark: 8 }],
  pegs: [
    { x: 40, y: 55 },
    { x: 70, y: 70 },
  ],
  tray: [12],
};

// This function puts each gear on the peg that "solve" gives and turns the handle.
function playSolution(puzzle: GearsPuzzle) {
  const placement: Placement = solve(puzzle) ?? [];
  const puts = placement.flatMap((teeth: Teeth | null, index): GameEvent[] => {
    if (teeth === null) return [];
    return [
      { type: "select", item: { type: "peg", index } },
      { type: "gear", teeth },
    ];
  });
  const events: GameEvent[] = [...puts, { type: "turn" }, { type: "stop" }];
  return events.reduce((state, event) => transition(state, event), initialState(puzzle));
}

describe("gears solver", () => {
  // Rule (example): "the correct placement of step 9"
  it("finds only the placement of the example", () => {
    expect(findSolutions(easy, 10)).toEqual([[null, null, 8, 12, null, null]]);
    expect(solve(easy)).toEqual([null, null, 8, 12, null, null]);
  });

  // Rule: "Exactly one placement of all gears of the tray makes each mark correct. A swap of two gears with the same
  // teeth gives the same placement."
  it.each([
    ["the medium puzzle", medium],
    ["the hard puzzle", hard],
    ["the puzzle with one way", oneWay],
  ])("counts one placement for %s with gears of the same size", (_name, puzzle) => {
    expect(findSolutions(puzzle, 10)).toHaveLength(1);
  });

  it("finds the two placements of a puzzle that has two", () => {
    const list = findSolutions(two, 10);
    expect(list).toHaveLength(2);
    expect(list).toContainEqual([null, null, 8, 8, null, null]);
    expect(list).toContainEqual([null, null, 8, null, 8, null]);
  });

  it("stops at the limit", () => {
    expect(findSolutions(two, 1)).toHaveLength(1);
  });

  it("gives no placement when no placement is correct", () => {
    expect(findSolutions(none, 10)).toEqual([]);
    expect(solve(none)).toBeNull();
  });

  // Rule: "11 placements fit on this board. Two of them turn both marked gears"
  it.each([
    ["the example", easy, 2],
    ["the medium puzzle", medium, 3],
    ["the medium puzzle with few ways", mediumFewWays, 2],
    ["the puzzle with one way", oneWay, 1],
    // Rule: "When the gears tell one gear to turn in both directions, the gears are locked, and no gear turns."
    ["the puzzle with a locked placement", lockable, 1],
  ])("counts the ways of %s", (_name, puzzle, ways) => {
    expect(countWays(puzzle)).toBe(ways);
  });

  it.each([
    ["the example", easy],
    ["the medium puzzle", medium],
    ["the hard puzzle", hard],
    ["the puzzle with a locked placement", lockable],
  ])("solves %s with no wrong turn", (_name, puzzle) => {
    const state = playSolution(puzzle);
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(0);
  });
});

describe("gears data check with a search", () => {
  it.each([
    ["the example", easy],
    ["the medium puzzle", medium],
    ["the hard puzzle", hard],
  ])("accepts %s", (_name, puzzle) => {
    expect(findPuzzleProblems(puzzle)).toEqual([]);
    expect(findSolutionProblems(puzzle)).toEqual([]);
  });

  // Rules: "A search finds no correct placement of the gears, or two or more correct placements.", "Too few
  // placements turn all marked gears. Easy needs 2 or more, and medium and hard need 3 or more." and "Hard: without
  // ↻, only one placement is correct."
  it.each([
    ["no correct placement", none],
    ["two correct placements", two],
    ["1 way in an easy puzzle", oneWay],
    ["2 ways in a medium puzzle", mediumFewWays],
    ["no need of ↻ in a hard puzzle", hardNoNeed],
  ])("refuses a puzzle with %s", (_name, puzzle) => {
    expect(findPuzzleProblems(puzzle)).toEqual([]);
    expect(findSolutionProblems(puzzle)).not.toEqual([]);
  });
});
