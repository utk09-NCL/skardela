// oxlint-disable max-lines, max-lines-per-function -- a rule test file has one describe block for each group of rules
import { describe, expect, it } from "vitest";
import example from "./examples/cascade-0000.json";
import { findPuzzleProblems, levelRules, type CascadePuzzle } from "./puzzle";
import {
  dropBall,
  isCorrect,
  placeOf,
  readBoard,
  startSetting,
  switchCount,
  switchIndex,
  type Side,
} from "./rules-check";

// The example is the rules.md example: easy, switch 2 of row 2 is locked to the right, bins ".1.2".
const easy = example as CascadePuzzle;

const L: Side = "left";
const R: Side = "right";

describe("cascade switch numbers", () => {
  // Rule: "Row 1 has 1 switch, and each row has one switch more than the row above it."
  it("counts the switches of a triangle", () => {
    expect(switchCount(1)).toBe(1);
    expect(switchCount(3)).toBe(6);
    expect(switchCount(4)).toBe(10);
    expect(switchCount(5)).toBe(15);
  });

  // Rule: "The rows have numbers from 1, from the top. The switches of a row have numbers from 1, from the left."
  it("numbers the switches row by row from the top and from the left", () => {
    expect(switchIndex(0, 0)).toBe(0);
    expect(switchIndex(1, 0)).toBe(1);
    expect(switchIndex(1, 1)).toBe(2);
    expect(switchIndex(2, 0)).toBe(3);
    expect(switchIndex(2, 1)).toBe(4);
    expect(switchIndex(2, 2)).toBe(5);
  });

  it("gives back the place of each index", () => {
    expect(placeOf(4)).toEqual({ row: 2, place: 1 });
    for (let index = 0; index < switchCount(5); index += 1) {
      const { row, place } = placeOf(index);
      expect(switchIndex(row, place)).toBe(index);
    }
  });
});

describe("cascade level table", () => {
  // Rule: the table in "## Board".
  it("has the rows, balls and locks of each level", () => {
    expect(levelRules.easy).toEqual({ rows: 3, balls: 2, locks: { min: 1, max: 2 } });
    expect(levelRules.medium).toEqual({ rows: 4, balls: 3, locks: { min: 1, max: 2 } });
    expect(levelRules.hard).toEqual({ rows: 5, balls: 4, locks: { min: 1, max: 2 } });
  });
});

describe("cascade readBoard", () => {
  // Rule: "`<` A locked switch that points left", "`>` ... right", "`.` A switch that is not locked".
  it("reads the locks of the example", () => {
    const board = readBoard(easy.switches, easy.bins);
    expect(board.rows).toBe(3);
    expect(board.locks).toEqual([null, R, null, null, null, null]);
  });

  // Rule: "`1`, `2`, `3`, `4` The ball that must land in this bin" and "The bins have numbers from 1, from the left."
  it("reads the bin of each ball, from 0", () => {
    const board = readBoard(easy.switches, easy.bins);
    expect(board.targets).toEqual([1, 3]);
  });

  // Rule: "`<` A locked switch that points left". Also: a ball number can come in any order.
  it("reads a left lock and balls in any bin order", () => {
    const board = readBoard(["<"], "21");
    expect(board.rows).toBe(1);
    expect(board.locks).toEqual([L]);
    expect(board.targets).toEqual([1, 0]);
  });
});

describe("cascade startSetting", () => {
  // Rule: "At the start, each switch that is not locked points right."
  it("points each switch that is not locked to the right", () => {
    const board = readBoard(["."], "1.");
    expect(startSetting(board)).toEqual([R]);
  });

  // Rule: "A locked switch ... points left or right, as the puzzle gives."
  it("points each locked switch to its side", () => {
    const board = readBoard(["<", ">.", "..."], "1.2.");
    expect(startSetting(board)).toEqual([L, R, R, R, R, R]);
  });
});

describe("cascade dropBall", () => {
  // Rule: "A ball at a switch that points left goes to the switch below on the left."
  // Rule: "After the last row, a ball from switch s lands in bin s when the switch points left."
  it("sends a ball left through all rows into bin 0", () => {
    const board = readBoard([".", "..", "..."], "1...");
    const drop = dropBall(board, [L, L, L, L, L, L]);
    expect(drop.passes).toEqual([
      { index: 0, side: L },
      { index: 1, side: L },
      { index: 3, side: L },
    ]);
    expect(drop.bin).toBe(0);
  });

  // Rule: "A ball at a switch that points right goes to the switch below on the right."
  // Rule: "... and in bin s + 1 when it points right."
  it("sends a ball right through all rows into the last bin", () => {
    const board = readBoard([".", "..", "..."], "...1");
    const drop = dropBall(board, [R, R, R, R, R, R]);
    expect(drop.passes.map((pass) => pass.index)).toEqual([0, 2, 5]);
    expect(drop.bin).toBe(3);
  });

  // Rule: "It passes one switch in each row."
  // Rule: "A ball at a switch that points right goes to the switch below on the right: from row r, switch s to
  // row r + 1, switch s + 1."
  it("passes one switch in each row", () => {
    const board = readBoard([".", "..", "...", "...."], "1....");
    const drop = dropBall(board, [R, L, R, L, R, L, R, L, R, L]);
    expect(drop.passes).toHaveLength(4);
    // Right at index 0 (row 1, switch 1), right at index 2 (row 2, switch 2), left at index 5 (row 3, switch 3)
    // and right at index 8 (row 4, switch 3).
    expect(drop.passes.map((pass) => pass.index)).toEqual([0, 2, 5, 8]);
  });

  // Rule: "from row r, switch s to row r + 1, switch s" (left) and "to row r + 1, switch s + 1" (right).
  it("follows a mixed path", () => {
    const board = readBoard([".", "..", "..."], "1...");
    const drop = dropBall(board, [L, R, L, L, L, L]);
    // Left at index 0, right at index 1 (row 2, switch 1), left at index 4 (row 3, switch 2).
    expect(drop.passes.map((pass) => pass.index)).toEqual([0, 1, 4]);
    expect(drop.bin).toBe(1);
  });

  // Rule: "A switch that is not locked flips to the other side after each ball passes it."
  it("flips each switch that the ball passed and keeps the others", () => {
    const board = readBoard([".", "..", "..."], "...1");
    const drop = dropBall(board, [R, L, R, L, L, R]);
    // The ball passes indexes 0, 2 and 5.
    expect(drop.after).toEqual([L, L, L, L, L, L]);
  });

  // Rule: "A locked switch never flips."
  it("does not flip a locked switch", () => {
    const board = readBoard([".", ">.", "..."], ".1.2");
    const drop = dropBall(board, [L, R, R, R, L, R]);
    expect(drop.passes).toEqual([
      { index: 0, side: L },
      { index: 1, side: R },
      { index: 4, side: L },
    ]);
    expect(drop.bin).toBe(1);
    expect(drop.after).toEqual([R, R, R, R, R, R]);
  });

  // Rule: "It points left or right, as the puzzle gives." A locked switch uses its side from the board.
  it("uses the side of the board for a locked switch, not the given side", () => {
    const board = readBoard([".", ">.", "..."], ".1.2");
    const drop = dropBall(board, [L, L, L, L, L, L]);
    expect(drop.passes[1]).toEqual({ index: 1, side: R });
    expect(drop.bin).toBe(1);
    expect(drop.after).toEqual([R, R, L, L, R, L]);
  });

  // Rule: "A locked switch never flips." Also for a locked switch that points left.
  it("keeps a locked left switch on the left", () => {
    const board = readBoard(["<"], "1.");
    const drop = dropBall(board, [R]);
    expect(drop.bin).toBe(0);
    expect(drop.after).toEqual([L]);
  });

  // Rule: the example, step 3: ball 1 lands in bin 2, its bin. Row 1, switch 1 and row 3, switch 2 flip to the right.
  it("drops ball 1 of the example from the setting of step 2", () => {
    const board = readBoard(easy.switches, easy.bins);
    const drop = dropBall(board, [L, R, L, R, L, R]);
    expect(drop.passes).toEqual([
      { index: 0, side: L },
      { index: 1, side: R },
      { index: 4, side: L },
    ]);
    expect(drop.bin).toBe(1);
    expect(drop.after).toEqual([R, R, L, R, R, R]);
  });

  // Rule: the example, step 5: ball 2 goes right, left, right and lands in bin 3.
  it("drops ball 2 of the example into the wrong bin", () => {
    const board = readBoard(easy.switches, easy.bins);
    const drop = dropBall(board, [R, R, L, R, R, R]);
    expect(drop.passes).toEqual([
      { index: 0, side: R },
      { index: 2, side: L },
      { index: 4, side: R },
    ]);
    expect(drop.bin).toBe(2);
  });

  // Rule: the example: "At the start ... ball 1 goes right three times and lands in bin 4."
  it("drops a ball of the example from the start setting into bin 3", () => {
    const board = readBoard(easy.switches, easy.bins);
    const drop = dropBall(board, startSetting(board));
    expect(drop.bin).toBe(3);
    expect(drop.after).toEqual([L, R, L, R, R, L]);
  });

  // Rule: "A switch that is not locked flips to the other side after each ball passes it."
  it("does not change the sides that it gets", () => {
    const board = readBoard([".", "..", "..."], "1...");
    const sides = [R, R, R, R, R, R];
    dropBall(board, sides);
    expect(sides).toEqual([R, R, R, R, R, R]);
  });
});

describe("cascade isCorrect", () => {
  const board = readBoard(easy.switches, easy.bins);

  // Rule: "Each setting that lands each ball in its bin is correct." The example, steps 6 to 8.
  it("accepts the setting of the example", () => {
    expect(isCorrect(board, [L, R, R, R, L, R])).toBe(true);
  });

  // Rule: the example: "The start setting is not correct".
  it("refuses the start setting of the example", () => {
    expect(isCorrect(board, startSetting(board))).toBe(false);
  });

  // Rule: the example, step 5: ball 2 lands in bin 3, and its bin is bin 4.
  it("refuses a setting where only the second ball is wrong", () => {
    expect(isCorrect(board, [L, R, L, R, L, R])).toBe(false);
  });

  // Rule: "A switch that no ball passes can point either way."
  it("accepts either side at a switch that no ball passes", () => {
    expect(isCorrect(board, [L, R, R, L, L, R])).toBe(true);
  });

  // Rule: "A locked switch does not turn." Its side in the setting does not matter.
  it("ignores the side that a setting gives for a locked switch", () => {
    expect(isCorrect(board, [L, L, R, R, L, R])).toBe(true);
  });

  // Rule: "The balls drop one at a time", each ball with the sides after the ball before it.
  it("uses the flips of the first ball for the second ball", () => {
    // Ball 2 needs row 1, switch 1 on the right. Ball 1 flips it, thus it must start on the left.
    expect(isCorrect(board, [R, R, R, R, L, R])).toBe(false);
  });
});

describe("cascade findPuzzleProblems", () => {
  const medium: CascadePuzzle = {
    ...easy,
    id: "cascade-medium-0",
    difficulty: "medium",
    switches: [".", ".>", "...", "...."],
    bins: ".1.23",
  };
  const hard: CascadePuzzle = {
    ...easy,
    id: "cascade-hard-0",
    difficulty: "hard",
    switches: [".", "..", "<..", "....", "....>"],
    bins: "12.34.",
  };
  const make = (patch: Partial<CascadePuzzle>): CascadePuzzle => ({ ...easy, ...patch });

  it("accepts the example", () => {
    expect(findPuzzleProblems(easy)).toEqual([]);
  });

  it("accepts a medium and a hard puzzle", () => {
    expect(findPuzzleProblems(medium)).toEqual([]);
    expect(findPuzzleProblems(hard)).toEqual([]);
  });

  // Rule: "`switches` does not have the rows of its level, or row r does not have r characters."
  it("refuses a puzzle with too few or too many rows", () => {
    expect(findPuzzleProblems(make({ switches: [".", ">."], bins: ".1." }))).not.toEqual([]);
    expect(
      findPuzzleProblems(make({ switches: [".", ">.", "...", "...."], bins: ".1.2." })),
    ).not.toEqual([]);
  });

  it("refuses a medium puzzle with the rows of an easy puzzle", () => {
    expect(
      findPuzzleProblems({ ...medium, switches: [".", ">.", "..."], bins: "1.23" }),
    ).not.toEqual([]);
  });

  // Rule: "... or row r does not have r characters."
  it("refuses a row with the wrong length", () => {
    expect(findPuzzleProblems(make({ switches: [".", ">", "..."] }))).not.toEqual([]);
    expect(findPuzzleProblems(make({ switches: [".", ">..", "..."] }))).not.toEqual([]);
    expect(findPuzzleProblems(make({ switches: [".", ">.", ".."] }))).not.toEqual([]);
  });

  // Rule: "`switches` has a character that is not in the table."
  it("refuses a switch character that is not in the table", () => {
    expect(findPuzzleProblems(make({ switches: [".", ">x", "..."] }))).not.toEqual([]);
    expect(findPuzzleProblems(make({ switches: [".", ">.", "..#"] }))).not.toEqual([]);
  });

  // Rule: "The puzzle does not have 1 or 2 locked switches."
  it("refuses a puzzle with no locked switch", () => {
    expect(findPuzzleProblems(make({ switches: [".", "..", "..."] }))).not.toEqual([]);
  });

  it("accepts a puzzle with two locked switches", () => {
    expect(findPuzzleProblems(make({ switches: [".", ">.", "<.."] }))).toEqual([]);
  });

  it("refuses a puzzle with three locked switches", () => {
    expect(findPuzzleProblems(make({ switches: [".", ">>", "<.."] }))).not.toEqual([]);
  });

  // Rule: "`bins` does not have one character more than the rows of its level".
  it("refuses a bins string with the wrong length", () => {
    expect(findPuzzleProblems(make({ bins: ".1." }))).not.toEqual([]);
    expect(findPuzzleProblems(make({ bins: ".1.2." }))).not.toEqual([]);
  });

  // Rule: "... or it has a character that is not in the table."
  it("refuses a bin character that is not in the table", () => {
    expect(findPuzzleProblems(make({ bins: ".1x2" }))).not.toEqual([]);
    expect(findPuzzleProblems(make({ bins: ".5.2" }))).not.toEqual([]);
  });

  // Rule: "The ball numbers in `bins` are not 1 to the balls of the level, with each number one time."
  it("refuses a repeated ball number", () => {
    expect(findPuzzleProblems(make({ bins: ".1.1" }))).not.toEqual([]);
  });

  it("refuses a missing ball number", () => {
    expect(findPuzzleProblems(make({ bins: ".1.." }))).not.toEqual([]);
  });

  it("refuses a ball number that the level does not have", () => {
    expect(findPuzzleProblems(make({ bins: ".1.3" }))).not.toEqual([]);
    expect(findPuzzleProblems(make({ bins: ".1.4" }))).not.toEqual([]);
  });

  it("refuses a hard puzzle with a missing ball 4", () => {
    expect(findPuzzleProblems({ ...hard, bins: "12.3.." })).not.toEqual([]);
  });
});
