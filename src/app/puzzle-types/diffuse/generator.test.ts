import { describe, expect, it } from "vitest";
import { levels } from "../../../shared/difficulty";
import { baseOf } from "../../../test/puzzle-base";
import { makePuzzle } from "../registry";
import { candidate, generate } from "./generator";
import { dropIds, findPuzzleProblems, levelRules, type DiffusePuzzle } from "./puzzle";
import { allColours, readBoard, spreadDrops, type Board } from "./rules-check";
import { findSolutionProblems } from "./solver";
import { isMatch, markOf, placementAt, spreadAll, type Spreads } from "./spreads";

function problemsOf(puzzle: DiffusePuzzle): string[] {
  return [...findPuzzleProblems(puzzle), ...findSolutionProblems(puzzle)];
}

// The end of a placement from the fast spread, as "spreadDrops" gives it. The fast spread does not have
// the hexagons of the drops, thus these hexagons have no colour.
function fastEnd(spreads: Spreads, number: number, size: number) {
  return Array.from(
    { length: size * size },
    (_, index) =>
      allColours.find((colour) => isMatch(spreads, number, markOf(size, index, colour))) ?? null,
  );
}

// The same end from the plain spread of the game.
function plainEnd(board: Board, spreads: Spreads, number: number) {
  const placement = placementAt(spreads, number);
  const drops = Object.values(placement);
  const end = spreadDrops(board, placement).at(-1) ?? [];
  return end.map((colour, index) => (drops.includes(index) ? null : colour));
}

describe("diffuse fast spread", () => {
  // The search and the generator use the fast spread. The game uses the plain spread. They must always agree.
  it("gives the same end as the plain spread of the game, with and without a late drop", () => {
    const boards = [
      ...levels.map((level) => generate(baseOf("diffuse", level, 7))),
      ...dropIds.map((late) => ({ ...generate(baseOf("diffuse", "hard", 8)), late })),
    ].map((puzzle) => readBoard(puzzle));
    for (const board of boards) {
      const spreads = spreadAll(board);
      // A sample of the placements, because the plain spread is slow.
      const step = Math.ceil(spreads.count / 150);
      for (let number = 0; number < spreads.count; number += step) {
        expect(fastEnd(spreads, number, board.size)).toEqual(plainEnd(board, spreads, number));
      }
    }
  });

  it("has each placement one time, and counts a swap of two red drops only when one of them is late", () => {
    const puzzle = generate(baseOf("diffuse", "hard", 7));
    // 49 hexagons without 5 walls and 5 marks: 39 hexagons can hold a drop.
    const ordered = 39 * 38 * 37;
    const count = (late: DiffusePuzzle["late"]) => spreadAll(readBoard({ ...puzzle, late })).count;
    expect(count("red1")).toBe(ordered);
    expect(count("red2")).toBe(ordered);
    expect(count("blue")).toBe(ordered / 2);
  });
});

describe("diffuse generator boards", () => {
  // The search of 10 hard boards takes more than a second, thus a slow computer needs more time than the default limit.
  it.each(levels)(
    "puts the walls and the marks of the level %s on a random board, with one correct placement",
    { timeout: 20_000 },
    (level) => {
      const seeds = Array.from({ length: 10 }, (_, seed) => seed + 1);
      const puzzles = seeds
        .map((seed) => candidate(seed, baseOf("diffuse", level)))
        .filter((puzzle) => puzzle !== null);
      expect(puzzles).toHaveLength(seeds.length);
      for (const puzzle of puzzles) {
        expect(problemsOf(puzzle)).toEqual([]);
        expect("late" in puzzle).toBe(levelRules[level].hasLate);
      }
    },
  );

  it("selects each drop of hard as the late drop", () => {
    // The first seed of each late drop, in the order of "dropIds".
    const late = [1, 2, 9].map((seed) => candidate(seed, baseOf("diffuse", "hard"))?.late);
    expect(late).toEqual(dropIds);
  });
});

describe("diffuse generator puzzles", () => {
  it("makes a puzzle that passes all data checks, with the fields of its ID", () => {
    for (const level of levels) {
      const base = baseOf("diffuse", level, 7);
      const puzzle = generate(base);
      expect(puzzle).toMatchObject({ ...base, type: "diffuse" });
      expect(problemsOf(puzzle)).toEqual([]);
    }
  });

  it("makes the same puzzle again for the same ID, and a different puzzle for the next day", () => {
    for (const level of levels) {
      const puzzle = generate(baseOf("diffuse", level, 7));
      expect(generate(baseOf("diffuse", level, 7))).toEqual(puzzle);
      expect(generate(baseOf("diffuse", level, 8)).cells).not.toEqual(puzzle.cells);
    }
  });

  // The board of a day must not change, because each player of that day gets the same puzzle.
  // A change to the generator or to the rules that changes these boards changes the puzzles of each day.
  it.each([
    ["easy", ["...p.", "#..#.", ".b...", "#.r..", "....."], undefined],
    ["medium", [".....b", "...#.#", ".p.r.p", "......", "..#...", "....#."], undefined],
    ["hard", ["r...p..", ".......", "....#..", ".#..b..", "..b#...", "...#...", ".#.b..."], "blue"],
  ] as const)("makes the fixed %s board of day 1049", async (level, cells, late) => {
    const puzzle = await makePuzzle("diffuse", level, 1049);
    expect(puzzle.cells).toEqual(cells);
    expect(puzzle.late).toBe(late);
  });
});
