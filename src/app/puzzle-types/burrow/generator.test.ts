import { describe, expect, it } from "vitest";
import { levels } from "../../../shared/difficulty";
import { baseOf } from "../../../test/puzzle-base";
import { firstDay, randomNumbers } from "../../daily";
import { makePuzzle } from "../registry";
import { candidate, dailyBoards, gap, generate } from "./generator";
import { findPuzzleProblems, levelRules } from "./puzzle";

// The number of times that a character is on a board.
function countOf(board: readonly string[], character: string): number {
  return board.join("").split(character).length - 1;
}

// The boards that the player sees again before the end of the gap, in the days of a schedule.
function earlyBoards(days: readonly (readonly string[])[]): string[] {
  const lastUse = new Map<string, number>();
  return days.flatMap((board, day) => {
    const shown = board.join("/");
    const isEarly = day - (lastUse.get(shown) ?? -Infinity) < gap;
    lastUse.set(shown, day);
    return isEarly ? [`${shown} on day ${day}`] : [];
  });
}

describe("burrow generator boards", () => {
  it("puts the rocks and the moles of the level on a random board", () => {
    for (const level of levels) {
      const { size, moles, rocks } = levelRules[level];
      for (let seed = 1; seed <= 20; seed += 1) {
        const { board } = candidate(seed, baseOf("burrow", level));
        expect(board).toHaveLength(size);
        expect(countOf(board, "M")).toBe(moles);
        expect(countOf(board, "#")).toBeGreaterThanOrEqual(rocks.min);
        expect(countOf(board, "#")).toBeLessThanOrEqual(rocks.max);
      }
    }
  });

  it("puts each number of rocks from 4 to 8 on some hard board", () => {
    const counts = new Set(
      Array.from({ length: 200 }, (_, seed) =>
        countOf(candidate(seed, baseOf("burrow", "hard")).board, "#"),
      ),
    );
    expect([...counts].toSorted((a, b) => a - b)).toEqual([4, 5, 6, 7, 8]);
  });
});

describe("burrow generator puzzles", () => {
  it("makes a puzzle that passes the data check, with the fields of its ID", () => {
    for (const level of levels) {
      for (const number of [7, firstDay + 3, randomNumbers.min + 12]) {
        const base = baseOf("burrow", level, number);
        const puzzle = generate(base, number);
        expect(puzzle).toMatchObject({ ...base, type: "burrow" });
        expect(findPuzzleProblems(puzzle)).toEqual([]);
      }
    }
  });

  it("makes the same puzzle again for the same ID, and a different puzzle for the next day", () => {
    for (const number of [7, firstDay + 3, randomNumbers.min + 12]) {
      const puzzle = generate(baseOf("burrow", "medium", number), number);
      expect(generate(baseOf("burrow", "medium", number), number)).toEqual(puzzle);
      expect(generate(baseOf("burrow", "medium", number + 1), number + 1).board).not.toEqual(
        puzzle.board,
      );
    }
  });
});

describe("burrow generator fixed boards", () => {
  // The board of a day must not change, because each player of that day gets the same puzzle.
  // A change to the generator or to the rules that changes these boards changes the puzzles of each day.
  // Day 1049 is before the schedule. Day 1100 is in the schedule.
  it.each([
    ["easy", 1049, ["......", "......", "M.....", "......", "....M.", "......"]],
    ["easy", 1100, ["......", "M.....", "..M...", "......", "......", "......"]],
    ["medium", 1049, [".......", "M....M.", ".......", ".......", ".......", "....M..", "......."]],
    ["medium", 1100, ["..M....", "..M....", ".......", ".......", "......M", ".......", "......."]],
    [
      "hard",
      1049,
      [
        "......#.",
        "#..#.#..",
        "........",
        ".....#.M",
        ".......M",
        "......M#",
        ".M......",
        "........",
      ],
    ],
    [
      "hard",
      1100,
      [
        "....#...",
        ".M......",
        ".#......",
        ".......M",
        "#.#.....",
        ".......#",
        "...#..M.",
        ".M.#....",
      ],
    ],
  ] as const)("makes the fixed %s board of day %i", async (level, day, board) => {
    expect((await makePuzzle("burrow", level, day)).board).toEqual(board);
  });
});

describe("burrow daily schedule", () => {
  // Easy has only 630 different boards, thus random boards alone repeat after some weeks.
  it.each(levels)("shows no %s board again inside the gap, in 3 years", (level) => {
    expect(earlyBoards(dailyBoards(baseOf("burrow", level), firstDay + 1095))).toEqual([]);
  });

  it("gives the puzzle of a day the board of that day in the schedule", () => {
    const day = firstDay + 40;
    expect(generate(baseOf("burrow", "easy", day), day).board).toEqual(
      dailyBoards(baseOf("burrow", "easy"), day).at(-1),
    );
  });
});
