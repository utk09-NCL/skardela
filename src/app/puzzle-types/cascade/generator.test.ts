import { describe, expect, it } from "vitest";
import { levels } from "../../../shared/difficulty";
import { baseOf } from "../../../test/puzzle-base";
import { firstDay, randomNumbers } from "../../daily";
import { makePuzzle } from "../registry";
import {
  allLayouts,
  candidate,
  dailyLayouts,
  dailyOrder,
  gap,
  generate,
  isGoodLayout,
  type Layout,
} from "./generator";
import { findPuzzleProblems, levelRules, type CascadePuzzle } from "./puzzle";
import { findSolutionProblems } from "./solver";

// The text of a layout, to compare two layouts.
function keyOf(layout: Layout): string {
  return `${layout.switches.join("/")} ${layout.bins}`;
}

// The layouts that the player sees again before the end of the gap, in the days of a schedule.
function earlyLayouts(days: readonly Layout[]): string[] {
  const lastUse = new Map<string, number>();
  return days.flatMap((layout, day) => {
    const shown = keyOf(layout);
    const isEarly = day - (lastUse.get(shown) ?? -Infinity) < gap;
    lastUse.set(shown, day);
    return isEarly ? [`${shown} on day ${day}`] : [];
  });
}

function problemsOf(puzzle: CascadePuzzle): string[] {
  return [...findPuzzleProblems(puzzle), ...findSolutionProblems(puzzle)];
}

describe("cascade generator random puzzles", () => {
  it("locks 1 or 2 switches and gives each ball its own bin, or gives null", () => {
    for (const level of levels) {
      const { rows, balls } = levelRules[level];
      const base = baseOf("cascade", level);
      const results = Array.from({ length: 50 }, (_, seed) => candidate(seed + 1, level));
      const layouts = results.filter((layout): layout is Layout => layout !== null);
      // Some seeds land two balls in the same bin. They give no puzzle.
      expect(layouts.length).toBeGreaterThan(0);
      expect(layouts.length).toBeLessThan(results.length);
      for (const layout of layouts) {
        const locked = layout.switches.join("").replaceAll(".", "").length;
        expect(layout.switches).toHaveLength(rows);
        expect(locked).toBeGreaterThanOrEqual(1);
        expect(locked).toBeLessThanOrEqual(2);
        expect(layout.bins.replaceAll(".", "")).toHaveLength(balls);
        // The random setting lands each ball in its bin, thus only the search checks can fail.
        expect(findPuzzleProblems({ ...base, type: "cascade", ...layout })).toEqual([]);
      }
    }
  });
});

describe("cascade generator lists", () => {
  // See "## Puzzles" in "rules.md": "Easy has 264 puzzles that pass the data checks, medium has 2,351".
  it.each([
    ["easy", 264],
    ["medium", 2351],
  ] as const)("finds all puzzles of the level %s, each one time: %i", (level, count) => {
    const layouts = allLayouts(level);
    expect(layouts).toHaveLength(count);
    expect(new Set(layouts.map((layout) => keyOf(layout))).size).toBe(count);
    const base = baseOf("cascade", level);
    expect(layouts.filter((layout) => !isGoodLayout(layout, base))).toEqual([]);
  });

  it("gives the daily order with the same puzzles in a different order", () => {
    const layouts = allLayouts("easy").map((layout) => keyOf(layout));
    const order = dailyOrder("easy").map((layout) => keyOf(layout));
    expect(order.toSorted()).toEqual(layouts.toSorted());
    expect(order).not.toEqual(layouts);
    // The order is the same at each call.
    expect(dailyOrder("easy").map((layout) => keyOf(layout))).toEqual(order);
  });
});

describe("cascade generator puzzles", () => {
  it("makes a puzzle that passes all data checks, with the fields of its ID", () => {
    for (const level of levels) {
      for (const number of [7, firstDay + 3, randomNumbers.min + 12]) {
        const base = baseOf("cascade", level, number);
        const puzzle = generate(base, number);
        expect(puzzle).toMatchObject({ ...base, type: "cascade" });
        expect(problemsOf(puzzle)).toEqual([]);
      }
    }
  });

  it("makes the same puzzle again for the same ID, and a different puzzle for the next day", () => {
    for (const level of levels) {
      for (const number of [7, firstDay + 3, randomNumbers.min + 12]) {
        const puzzle = generate(baseOf("cascade", level, number), number);
        expect(generate(baseOf("cascade", level, number), number)).toEqual(puzzle);
        expect(keyOf(generate(baseOf("cascade", level, number + 1), number + 1))).not.toBe(
          keyOf(puzzle),
        );
      }
    }
  });
});

describe("cascade daily schedules", () => {
  // See "## Puzzles": "Thus a daily easy puzzle comes back only after 264 days, and a daily medium puzzle only
  // after 2,351 days."
  it.each([
    ["easy", 264],
    ["medium", 2351],
  ] as const)("goes through all %s puzzles before a puzzle comes back", (level, count) => {
    const days = Array.from({ length: count }, (_, day) => firstDay + day);
    const shown = days.map((day) => keyOf(generate(baseOf("cascade", level, day), day)));
    expect(new Set(shown).size).toBe(count);
    expect(keyOf(generate(baseOf("cascade", level, firstDay + count), firstDay + count))).toBe(
      shown[0],
    );
  });

  it("shows no hard puzzle again inside the gap, in 3 years", () => {
    expect(earlyLayouts(dailyLayouts(baseOf("cascade", "hard"), firstDay + 1095))).toEqual([]);
  });

  it("gives a hard daily puzzle the layout of its day in the schedule", () => {
    const day = firstDay + 40;
    const { switches, bins } = generate(baseOf("cascade", "hard", day), day);
    expect(dailyLayouts(baseOf("cascade", "hard"), day).at(-1)).toEqual({ switches, bins });
  });
});

describe("cascade generator fixed puzzles", () => {
  // The puzzle of a day must not change, because each player of that day gets the same puzzle.
  // A change to the generator or to the rules that changes these puzzles changes the puzzles of each day.
  // Day 1049 is before the schedules. Day 1100 is in the schedules. 100012 is a random puzzle.
  it.each([
    ["easy", 1049, [">", ">.", "..."], "..12"],
    ["easy", 1100, [">", ">.", "..."], "..12"],
    ["easy", 100_012, [".", "<.", "..>"], "1.2."],
    ["medium", 1049, [".", "<.", "...", "...."], "123.."],
    ["medium", 1100, [".", "..", ".<>", "...."], "21..3"],
    ["medium", 100_012, [">", "..", ".>.", "...."], "..312"],
    ["hard", 1049, [">", "..", "...", ">...", "....."], ".34.12"],
    ["hard", 1100, [">", "..", "...", "...>", "....."], "..2314"],
    ["hard", 100_012, ["<", "..", "...", "....", "....."], ".4132."],
  ] as const)("makes the fixed %s puzzle of number %i", async (level, number, switches, bins) => {
    const puzzle = await makePuzzle("cascade", level, number);
    expect(puzzle.switches).toEqual(switches);
    expect(puzzle.bins).toBe(bins);
  });
});
