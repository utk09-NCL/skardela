import { describe, expect, it } from "vitest";
import example from "./examples/diffuse-0000.json";
import { initialState, isSolved, scoreOf, transition, type GameEvent } from "./machine";
import type { DiffusePuzzle, DropId } from "./puzzle";
import { readBoard, type Placement } from "./rules-check";
import { findSolutionProblems, findSolutions, solve } from "./solver";

const easy = example as DiffusePuzzle;

// A hard puzzle with one correct placement: "red1" (late) 39, "red2" 20 and "blue" 24.
const hard: DiffusePuzzle = {
  ...easy,
  id: "diffuse-hard-1",
  difficulty: "hard",
  late: "red1",
  cells: ["....#..", ".#..p..", "..#..r.", "....b..", ".......", ".#.p...", "...p..#"],
};

// The purple mark at row 1, hexagon 1 is between walls, thus no placement is correct.
const none: DiffusePuzzle = {
  ...easy,
  cells: ["p#...", "#....", "#rb..", ".....", "....."],
};

// A puzzle with more than one correct placement.
const many: DiffusePuzzle = {
  ...easy,
  cells: [".#...", "...r.", "..##.", "pb...", "....."],
};

// This function puts each drop on the hexagon that "solve" gives, spreads the drops and shows each turn.
function playSolution(puzzle: DiffusePuzzle) {
  const placement: Placement = solve(readBoard(puzzle)) ?? {};
  const puts = Object.entries(placement).flatMap(([drop, index]): GameEvent[] => [
    { type: "select", index },
    { type: "drop", drop: drop as DropId },
  ]);
  const events: GameEvent[] = [
    ...puts,
    { type: "spread" },
    ...Array.from({ length: 60 }, (): GameEvent => ({ type: "next" })),
  ];
  return events.reduce((state, event) => transition(state, event), initialState(puzzle));
}

describe("diffuse solver", () => {
  // Rule: "No other placement of the two drops makes all 3 marks match."
  it("finds only the placement of the example", () => {
    expect(findSolutions(readBoard(easy), 10)).toEqual([{ red1: 1, blue: 13 }]);
    expect(solve(readBoard(easy))).toEqual({ red1: 1, blue: 13 });
  });

  // Rule: "Exactly one placement of the drops makes each marked hexagon end in the colour of its mark."
  it("finds the placement of a hard puzzle with a late red drop", () => {
    expect(findSolutions(readBoard(hard), 10)).toEqual([{ red1: 39, red2: 20, blue: 24 }]);
  });

  it("gives the other names of the red drops when the other red drop is late", () => {
    const board = readBoard({ ...hard, late: "red2" });
    expect(findSolutions(board, 10)).toEqual([{ red1: 20, red2: 39, blue: 24 }]);
  });

  // Contract: "Two red drops that are both not late give one placement, not two."
  // Contract: ""red1" has the smaller index in each placement of the list."
  it("counts a swap of two red drops that are not late one time", () => {
    const board = readBoard({ difficulty: "hard", late: "blue", cells: ["rpb", "...", "..."] });
    expect(findSolutions(board, 10)).toEqual([{ red1: 6, red2: 7, blue: 4 }]);
  });

  // Rule: "## Example", the solve. Play the placement of the search.
  it.each([
    ["the example", easy],
    ["the hard puzzle", hard],
    ["a puzzle with more than one placement", many],
  ])("gives a placement that solves %s", (_, puzzle) => {
    const state = playSolution(puzzle);
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(0);
  });

  // Contract: "The search stops when it has "limit" placements."
  it.each([1, 2, 3])("stops at %i placements", (limit) => {
    expect(findSolutions(readBoard(many), limit)).toHaveLength(limit);
  });

  it("gives nothing when no placement is correct", () => {
    expect(findSolutions(readBoard(none), 2)).toEqual([]);
    expect(solve(readBoard(none))).toBeNull();
  });
});

describe("diffuse solution check", () => {
  it.each([
    ["easy", easy],
    ["hard", hard],
  ])("accepts an %s puzzle with one correct placement", (_, puzzle) => {
    expect(findSolutionProblems(puzzle)).toEqual([]);
  });

  // Rule: "A search finds no correct placement of the drops."
  // Rule: "A search finds two or more correct placements of the drops."
  it.each([
    ["no correct placement", none],
    ["two or more correct placements", many],
  ])("refuses a puzzle with %s", (_, puzzle) => {
    expect(findSolutionProblems(puzzle)).not.toEqual([]);
  });
});
