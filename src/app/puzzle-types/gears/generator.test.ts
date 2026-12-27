import { describe, expect, it } from "vitest";
import { levels } from "../../../shared/difficulty";
import { baseOf } from "../../../test/puzzle-base";
import { makePuzzle } from "../registry";
import { generate } from "./generator";
import { findPuzzleProblems, levelRules, type GearsPuzzle } from "./puzzle";
import type { Board } from "./rules-check";
import { countPlacements, type Counts } from "./search";
import { countWays, findSolutionProblems, findSolutions } from "./solver";

function problemsOf(puzzle: GearsPuzzle): string[] {
  return [...findPuzzleProblems(puzzle), ...findSolutionProblems(puzzle)];
}

// The board without the sign ↻.
function withoutSign(board: Board): Board {
  return { ...board, marked: board.marked.map(({ x, y, teeth, mark }) => ({ x, y, teeth, mark })) };
}

// The counts from the plain search of the data check.
function plainCounts(board: Board): Counts {
  return {
    ways: countWays(board),
    correct: findSolutions(board, Infinity).length,
    correctWithoutSign: findSolutions(withoutSign(board), Infinity).length,
  };
}

// The board with a smaller tray. Then the search has other placements, and often more than one is correct or none is.
function withoutFirstGear(board: Board): Board {
  return { ...board, tray: board.tray.slice(1) };
}

describe("gears fast search", () => {
  // The generator uses the fast search. The data check uses the plain search with the rules of the game.
  // They must always agree.
  it("counts the same placements as the plain search", () => {
    const boards = levels
      .flatMap((level) => [7, 8, 9].map((number) => generate(baseOf("gears", level, number))))
      .flatMap((puzzle) => [puzzle, withoutFirstGear(puzzle)]);
    for (const board of boards) expect(countPlacements(board)).toEqual(plainCounts(board));
  });

  it("counts only the placements that use the first peg, for a new peg", () => {
    for (const level of levels) {
      const board = generate(baseOf("gears", level, 7));
      const before = countPlacements({ ...board, pegs: board.pegs.slice(1) });
      const added = countPlacements(board, true);
      const all = countPlacements(board);
      expect(added.ways + before.ways).toBe(all.ways);
      expect(added.correct + before.correct).toBe(all.correct);
      expect(added.correctWithoutSign + before.correctWithoutSign).toBe(all.correctWithoutSign);
    }
  });
});

describe("gears generator puzzles", () => {
  it("makes puzzles that pass all data checks, with the fields of their ID", () => {
    for (const level of levels) {
      for (const number of [7, 8, 9]) {
        const base = baseOf("gears", level, number);
        const puzzle = generate(base);
        expect(puzzle).toMatchObject({ ...base, type: "gears" });
        expect(problemsOf(puzzle)).toEqual([]);
        const hasSign = puzzle.marked.some((gear) => gear.clockwise === true);
        expect(hasSign).toBe(levelRules[level].hasClockwise);
      }
    }
  });

  it("makes the same puzzle again for the same ID, and a different puzzle for the next day", () => {
    for (const level of levels) {
      const puzzle = generate(baseOf("gears", level, 7));
      expect(generate(baseOf("gears", level, 7))).toEqual(puzzle);
      expect(generate(baseOf("gears", level, 8)).pegs).not.toEqual(puzzle.pegs);
    }
  });
});

// The board of a day must not change, because each player of that day gets the same puzzle.
// A change to the generator or to the rules that changes these boards changes the puzzles of each day.
const fixedBoards: { readonly [level in keyof typeof levelRules]: Board } = {
  easy: {
    handle: { x: 12, y: 67, teeth: 8 },
    marked: [
      { x: 28, y: 30, teeth: 12, mark: 4 },
      { x: 68, y: 60, teeth: 12, mark: 8 },
    ],
    pegs: [
      { x: 13, y: 10 },
      { x: 48, y: 45 },
      { x: 28, y: 55 },
      { x: 44, y: 67 },
      { x: 28, y: 79 },
      { x: 53, y: 80 },
    ],
    tray: [8, 8],
  },
  medium: {
    handle: { x: 85, y: 47, teeth: 8 },
    marked: [
      { x: 49, y: 20, teeth: 12, mark: 4 },
      { x: 32, y: 51, teeth: 12, mark: 8 },
      { x: 49, y: 82, teeth: 12, mark: 4 },
    ],
    pegs: [
      { x: 74, y: 20 },
      { x: 25, y: 27 },
      { x: 69, y: 35 },
      { x: 57, y: 51 },
      { x: 69, y: 67 },
      { x: 25, y: 75 },
      { x: 81, y: 83 },
    ],
    tray: [8, 8, 8],
  },
  hard: {
    handle: { x: 93, y: 73, teeth: 8 },
    marked: [
      { x: 69, y: 16, teeth: 12, mark: 8 },
      { x: 25, y: 59, teeth: 16, mark: 6, clockwise: true },
      { x: 50, y: 89, teeth: 12, mark: 8 },
    ],
    pegs: [
      { x: 94, y: 16 },
      { x: 89, y: 31 },
      { x: 49, y: 41 },
      { x: 69, y: 41 },
      { x: 97, y: 45 },
      { x: 81, y: 57 },
      { x: 65, y: 69 },
      { x: 25, y: 89 },
      { x: 81, y: 89 },
    ],
    tray: [8, 8, 8, 8],
  },
};

describe("gears generator fixed boards", () => {
  it.each(levels)("makes the fixed %s board of day 1049", async (level) => {
    const { handle, marked, pegs, tray } = await makePuzzle("gears", level, 1049);
    expect({ handle, marked, pegs, tray }).toEqual(fixedBoards[level]);
  });
});
