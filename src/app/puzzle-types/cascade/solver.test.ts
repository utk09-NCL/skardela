// oxlint-disable max-lines-per-function -- a rule test file has one describe block for each group of rules
import { describe, expect, it } from "vitest";
import example from "./examples/cascade-0000.json";
import { initialState, isSolved, scoreOf, transition, type GameState } from "./machine";
import type { CascadePuzzle } from "./puzzle";
import { isCorrect, readBoard, startSetting, type Side } from "./rules-check";
import { countSolutions, findSolutionProblems, solve } from "./solver";

const easy = example as CascadePuzzle;

const L: Side = "left";
const R: Side = "right";

const make = (switches: string[], bins: string): CascadePuzzle => ({ ...easy, switches, bins });

// A puzzle with one solution, found by hand. Ball 1 goes left, left, right into bin 2.
// Then ball 2 goes left, right, right into bin 3.
const unique = make(["<", "..", "..."], ".12.");

// A puzzle with two solutions. Ball 1 goes left three times into bin 1.
// Ball 2 must land in bin 3. It has two paths, so the puzzle has two solutions.
const twoSolutions = make([".", "..", "<.."], "1.2.");

// A puzzle with no solution. Ball 1 must land in bin 4, but row 1, switch 1 is locked to the left.
const noSolution = make(["<", "..", "..."], "2..1");

// A puzzle where the start setting is correct: ball 1 lands in bin 4 and ball 2 in bin 3.
const startCorrect = make([".", ">.", "..."], "..21");

// This helper plays a setting with the machine: turn each switch to its side, then drop each ball.
function playSetting(puzzle: CascadePuzzle, setting: readonly Side[]): GameState {
  const board = readBoard(puzzle.switches, puzzle.bins);
  const start = startSetting(board);
  let state = initialState(puzzle);
  setting.forEach((side, index) => {
    if (side !== start[index]) {
      state = transition(state, { type: "turn", index });
    }
  });
  for (let ball = 0; ball < board.targets.length; ball += 1) {
    state = transition(transition(state, { type: "drop" }), { type: "land" });
  }
  return state;
}

describe("cascade solve", () => {
  // Rule: "A search finds the correct settings."
  it("finds the setting of the example", () => {
    const board = readBoard(easy.switches, easy.bins);
    const setting = solve(board);
    expect(setting).not.toBeNull();
    expect(isCorrect(board, setting as Side[])).toBe(true);
  });

  // Rule: the example. A switch that no ball passes keeps its start side.
  it("gives the start side at the switch that no ball passes", () => {
    const board = readBoard(easy.switches, easy.bins);
    // Row 3, switch 1 (index 3) is not passed. Its start side is the right.
    expect(solve(board)).toEqual([L, R, R, R, L, R]);
  });

  // Rule: the example steps 2 to 8. Playing the solution solves the puzzle with no wrong run.
  it("gives a setting that solves the example when it is played", () => {
    const board = readBoard(easy.switches, easy.bins);
    const state = playSetting(easy, solve(board) as Side[]);
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(0);
  });

  it("gives a setting that solves the puzzle with a locked left switch", () => {
    const board = readBoard(unique.switches, unique.bins);
    const setting = solve(board);
    expect(setting).toEqual([L, L, R, R, R, R]);
    const state = playSetting(unique, setting as Side[]);
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(0);
  });

  it("gives a setting that solves a puzzle with two solutions", () => {
    const board = readBoard(twoSolutions.switches, twoSolutions.bins);
    const setting = solve(board);
    expect(setting).not.toBeNull();
    const state = playSetting(twoSolutions, setting as Side[]);
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(0);
  });

  // Rule: "A search finds no correct setting."
  it("gives null when no setting is correct", () => {
    expect(solve(readBoard(noSolution.switches, noSolution.bins))).toBeNull();
  });

  it("gives null for a small board with no setting", () => {
    // The locked left switch sends both balls into bin 1, but ball 2 must land in bin 2.
    expect(solve(readBoard(["<"], "12"))).toBeNull();
  });

  it("solves a small board with one row", () => {
    const board = readBoard(["."], "21");
    // Ball 1 goes right into bin 2. The switch flips, then ball 2 goes left into bin 1.
    expect(solve(board)).toEqual([R]);
  });
});

describe("cascade countSolutions", () => {
  // Rule: "All correct settings send each ball the same way at each switch that it passes."
  // Rule: "A switch that no ball passes can point either way."
  it("counts the example as one solution", () => {
    expect(countSolutions(readBoard(easy.switches, easy.bins))).toBe(1);
  });

  it("counts a puzzle that has one path as one solution", () => {
    expect(countSolutions(readBoard(unique.switches, unique.bins))).toBe(1);
  });

  // Rule: "A search finds two correct settings that send a ball a different way at a switch."
  it("counts two solutions that differ at a switch that a ball passes", () => {
    expect(countSolutions(readBoard(twoSolutions.switches, twoSolutions.bins))).toBe(2);
  });

  it("counts two different ways of one ball on a small board", () => {
    // One ball must land in bin 2 of 3 bins. Left then right, or right then left.
    expect(countSolutions(readBoard([".", ".."], ".1."))).toBe(2);
  });

  // Rule: "A search finds no correct setting."
  it("counts 0 when no setting is correct", () => {
    expect(countSolutions(readBoard(noSolution.switches, noSolution.bins))).toBe(0);
    expect(countSolutions(readBoard(["<"], "12"))).toBe(0);
  });
});

describe("cascade findSolutionProblems", () => {
  it("finds no problem in the example", () => {
    expect(findSolutionProblems(easy)).toEqual([]);
  });

  it("finds no problem in a puzzle with one solution", () => {
    expect(findSolutionProblems(unique)).toEqual([]);
  });

  // Rule: "A search finds no correct setting."
  it("finds a problem when no setting is correct", () => {
    expect(findSolutionProblems(noSolution)).not.toEqual([]);
  });

  // Rule: "A search finds two correct settings that send a ball a different way at a switch."
  it("finds a problem when two solutions send a ball a different way", () => {
    expect(findSolutionProblems(twoSolutions)).not.toEqual([]);
  });

  // Rule: "The start setting is correct: each switch that is not locked points right, and each ball lands in its bin."
  it("finds a problem when the start setting is correct", () => {
    const board = readBoard(startCorrect.switches, startCorrect.bins);
    expect(isCorrect(board, startSetting(board))).toBe(true);
    expect(findSolutionProblems(startCorrect)).not.toEqual([]);
  });
});
