// oxlint-disable max-lines, max-lines-per-function -- a rule test file has one describe block for each group of rules
import { describe, expect, it } from "vitest";
import { deepFreeze } from "../../../test/deep-freeze";
import example from "./examples/diffuse-0000.json";
import {
  cellMarks,
  dropIds,
  findPuzzleProblems,
  levelRules,
  type DiffusePuzzle,
  type DropId,
} from "./puzzle";
import {
  checkMarks,
  colourOf,
  isCorrect,
  isSamePlacement,
  neighboursOf,
  readBoard,
  spreadDrops,
  type Board,
  type Colour,
  type Colours,
  type Placement,
} from "./rules-check";

// The example of "rules.md".
const easy = example as DiffusePuzzle;
const easyBoard = readBoard(easy);
// The placement of the wrong spread and the correct placement of the example.
const wrong: Placement = { red1: 1, blue: 8 };
const right: Placement = { red1: 1, blue: 13 };

const medium: DiffusePuzzle = {
  ...easy,
  id: "diffuse-medium-1",
  difficulty: "medium",
  cells: ["rbpr..", "####..", "......", "......", "......", "......"],
};

const hard: DiffusePuzzle = {
  ...easy,
  id: "diffuse-hard-1",
  difficulty: "hard",
  late: "red1",
  cells: ["....#..", ".#..p..", "..#..r.", "....b..", ".......", ".#.p...", "...p..#"],
};

// The letter of each colour, as in the boards of "## Example".
const letters = new Map<Colour | null, string>([
  [null, "."],
  ["red", "r"],
  ["blue", "b"],
  ["purple", "p"],
]);

// This helper draws the colours as rows of text. "#" is a wall.
function picture(board: Board, colours: Colours): string[] {
  const text = colours
    .map((colour, index) => [letters.get(colour), "#"][Number(board.walls[index])])
    .join("");
  return Array.from({ length: board.size }, (_, row) =>
    text.slice(row * board.size, (row + 1) * board.size),
  );
}

function pictures(board: Board, placement: Placement): string[][] {
  return spreadDrops(board, placement).map((colours) => picture(board, colours));
}

// The colours of the turn "turn" of a spread. A turn below 0 counts from the last turn.
function coloursAt(board: Board, placement: Placement, turn: number): Colours {
  return spreadDrops(board, placement).at(turn) ?? [];
}

// A small board for a test. Easy has the drops "red1" and "blue".
function smallBoard(cells: readonly string[]): Board {
  return readBoard({ difficulty: "easy", cells });
}

// A small board with the three drops of hard.
function lateBoard(late: DropId, cells: readonly string[]): Board {
  return readBoard({ difficulty: "hard", late, cells });
}

describe("diffuse levels", () => {
  // Rule: "## Board", the table of the levels, and "Hard has ... 2 red and 1 blue, 1 late".
  it.each([
    ["easy", 5, 3, 3, ["red1", "blue"], false],
    ["medium", 6, 4, 4, ["red1", "blue"], false],
    ["hard", 7, 5, 5, ["red1", "red2", "blue"], true],
  ] as const)("has the table of %s", (level, size, walls, marks, drops, hasLate) => {
    expect(levelRules[level]).toEqual({ size, walls, marks, drops, hasLate });
  });

  // Rule: "1 is the first drop key, 2 is the second and 3 is the third."
  it("has the drops in the order of the keys", () => {
    expect(dropIds).toEqual(["red1", "red2", "blue"]);
  });

  // Rule: "## Puzzle data", the table of the characters.
  it("has the five characters of the puzzle data", () => {
    expect([...cellMarks].toSorted()).toEqual([".", "#", "r", "b", "p"].toSorted());
  });
});

describe("diffuse readBoard", () => {
  // Rule: "`cells` has one string for each row. Each string has one character for each hexagon"
  it("reads the walls and the marks of the example", () => {
    const walls = new Set([4, 18, 24]);
    expect(easyBoard.size).toBe(5);
    expect(easyBoard.walls).toEqual(Array.from({ length: 25 }, (_, i) => walls.has(i)));
    const marks: (Colour | null)[] = Array.from({ length: 25 }, () => null);
    marks[2] = "red";
    marks[7] = "blue";
    marks[15] = "purple";
    expect(easyBoard.marks).toEqual(marks);
    expect(easyBoard.drops).toEqual(["red1", "blue"]);
    expect(easyBoard.late).toBeNull();
  });

  // Rule: "Hard has `late`: the late drop."
  it("reads the drops and the late drop of hard", () => {
    const board = readBoard(hard);
    expect(board.size).toBe(7);
    expect(board.drops).toEqual(["red1", "red2", "blue"]);
    expect(board.late).toBe("red1");
  });
});

describe("diffuse colourOf", () => {
  // Rule: "Easy and medium have "Red drop" and "Blue drop". Hard has "Red drop 1", "Red drop 2" and "Blue drop"."
  it.each([
    ["red1", "red"],
    ["red2", "red"],
    ["blue", "blue"],
  ] as const)("gives the colour of %s", (drop, colour) => {
    expect(colourOf(drop)).toBe(colour);
  });
});

describe("diffuse neighboursOf", () => {
  // Rule: "In row r, hexagon h is next to hexagons h − 1 and h + 1 of the same row."
  // Rule: "Odd rows: hexagon h is also next to hexagons h − 1 and h of the rows above and below."
  // Rule: "Even rows: hexagon h is also next to hexagons h and h + 1 of the rows above and below."
  // Rule: "A hexagon has 6 hexagons next to it, or fewer at the edge of the board."
  it.each([
    ["row 1, hexagon 1", 5, 0, [1, 5]],
    ["row 1, hexagon 5", 5, 4, [3, 8, 9]],
    ["row 2, hexagon 1", 5, 5, [0, 1, 6, 10, 11]],
    ["row 2, hexagon 3", 5, 7, [2, 3, 6, 8, 12, 13]],
    ["row 2, hexagon 5", 5, 9, [4, 8, 14]],
    ["row 3, hexagon 3", 5, 12, [6, 7, 11, 13, 16, 17]],
    ["row 5, hexagon 1", 5, 20, [15, 21]],
    ["row 5, hexagon 5", 5, 24, [18, 19, 23]],
    ["row 6, hexagon 1", 6, 30, [24, 25, 31]],
    ["row 6, hexagon 6", 6, 35, [29, 34]],
    ["row 4, hexagon 4", 7, 24, [17, 18, 23, 25, 31, 32]],
    ["row 7, hexagon 7", 7, 48, [40, 41, 47]],
  ])("gives the hexagons next to %s on a board of size %i", (_, size, index, expected) => {
    expect(neighboursOf(size, index)).toEqual(expected);
  });
});

describe("diffuse spread", () => {
  // Rule: "At turn 0, only the hexagons of the drops have a colour: the colour of the drop."
  it("has only the drops at turn 0", () => {
    expect(pictures(easyBoard, wrong)[0]).toEqual([".r..#", "...b.", ".....", "...#.", "....#"]);
  });

  // Rule: "## Example", step 4: "Turn 4 is the last turn".
  it("gives the wrong spread of the example", () => {
    const turns = pictures(easyBoard, wrong);
    expect(turns).toHaveLength(5);
    expect(turns[4]).toEqual(["rrrb#", "rrbbb", "rrpbb", "rpb#b", "rpbb#"]);
  });

  // Rule: "## Example", step 7: "Turn 1 and turn 4, the last turn".
  it("gives each turn of the correct spread of the example", () => {
    expect(pictures(easyBoard, right)).toEqual([
      [".r..#", ".....", "...b.", "...#.", "....#"],
      ["rrr.#", "rrbb.", "..bbb", "..b#.", "....#"],
      ["rrrp#", "rrbbb", "rpbbb", ".bb#b", "..bb#"],
      ["rrrp#", "rrbbb", "rpbbb", "pbb#b", ".bbb#"],
      ["rrrp#", "rrbbb", "rpbbb", "pbb#b", "bbbb#"],
    ]);
  });

  // Rule: "Odd rows: hexagon h is also next to hexagons h − 1 and h of the rows above and below."
  it("spreads from an odd row to the correct hexagons", () => {
    const board = smallBoard([".....", ".....", ".....", ".....", "....."]);
    expect(pictures(board, { red1: 12, blue: 24 })[1]).toEqual([
      ".....",
      ".rr..",
      ".rrr.",
      ".rrbb",
      "...bb",
    ]);
  });

  // Rule: "Even rows: hexagon h is also next to hexagons h and h + 1 of the rows above and below."
  it("spreads from an even row to the correct hexagons", () => {
    const board = smallBoard([".....", ".....", ".....", ".....", "....."]);
    expect(pictures(board, { red1: 7, blue: 20 })[1]).toEqual([
      "..rr.",
      ".rrr.",
      "..rr.",
      "b....",
      "bb...",
    ]);
  });

  // Rule: "All hexagons take their colours at the same time"
  it("moves each colour one hexagon in each turn", () => {
    const board = smallBoard([".....", "#####", "#####", "#####", "#####"]);
    expect(pictures(board, { red1: 0, blue: 4 }).map((rows) => rows[0])).toEqual([
      "r...b",
      "rr.bb",
      "rrpbb",
    ]);
  });

  // Rule: "purple, when red and blue hexagons are next to it." and "A purple hexagon does not spread."
  it("does not spread from a purple hexagon", () => {
    const board = smallBoard(["#####", "##.##", "#..##", "##.##", "#####"]);
    expect(pictures(board, { red1: 11, blue: 7 })).toEqual([
      ["#####", "##b##", "#r.##", "##.##", "#####"],
      ["#####", "##b##", "#rp##", "##.##", "#####"],
    ]);
  });

  // Rule: "A wall never takes a colour, and colour does not go through a wall."
  it("does not go through a row of walls", () => {
    const board = smallBoard([".....", "#####", ".....", ".....", "....."]);
    const last = coloursAt(board, { red1: 0, blue: 4 }, -1);
    expect(last.slice(5)).toEqual(Array.from({ length: 20 }, () => null));
  });

  // Rule: "When no turn changes a hexagon, the last turn is turn 0."
  it("has only turn 0 when walls and drops close in the drops", () => {
    const board = smallBoard(["..#", "##.", "..."]);
    expect(pictures(board, { red1: 0, blue: 1 })).toEqual([["rb#", "##.", "..."]]);
  });

  // Rule: "Hard: the late drop has its colour from turn 0 ... It spreads only from turn 2."
  // Rule: "A hexagon with a colour never changes its colour again."
  it("starts the spread of the late drop at turn 2", () => {
    const board = lateBoard("blue", [".....", "#####", ".####", "#####", "#####"]);
    expect(pictures(board, { red1: 0, red2: 10, blue: 4 }).map((rows) => rows[0])).toEqual([
      "r...b",
      "rr..b",
      "rrrbb",
    ]);
  });

  // Rule: "Hard: the late drop has its colour from turn 0, thus no other colour can take its hexagon."
  // Rule: "Hard: the spread does not stop at turn 1, because the late drop starts at turn 2."
  it("goes past a turn 1 with no change", () => {
    const board = lateBoard("blue", [".....", "#####", ".####", "#####", "#####"]);
    expect(pictures(board, { red1: 0, red2: 10, blue: 1 }).map((rows) => rows[0])).toEqual([
      "rb...",
      "rb...",
      "rbb..",
      "rbbb.",
      "rbbbb",
    ]);
  });

  // Rule: "Hard: the late drop is ... 2 red and 1 blue, 1 late" (a late red drop).
  it.each(["red1", "red2"] as const)("delays only %s when it is late", (late) => {
    const board = lateBoard(late, [".....", "#####", "...##", "#####", "#####"]);
    const places = { red1: { red1: 10, red2: 4 }, red2: { red1: 4, red2: 10 } }[late];
    const turns = pictures(board, { ...places, blue: 0 });
    expect(turns[1]).toEqual(["bb.rr", "#####", "r..##", "#####", "#####"]);
    expect(turns[2]).toEqual(["bbprr", "#####", "rr.##", "#####", "#####"]);
    expect(turns).toHaveLength(4);
  });

  // Rule: "When no turn changes a hexagon, the last turn is turn 0." (hard)
  it("has only turn 0 on hard when no drop can spread", () => {
    const board = lateBoard("blue", ["...", "###", "###"]);
    expect(pictures(board, { red1: 0, red2: 1, blue: 2 })).toHaveLength(1);
  });

  // Rule: "Keep the puzzle logic pure."
  it("does not change its input", () => {
    const board = deepFreeze(readBoard(easy));
    const placement = deepFreeze({ ...right });
    expect(spreadDrops(board, placement)).toHaveLength(5);
  });
});

describe("diffuse marks", () => {
  // Rule: "After a spread, each mark shows ✓ when its hexagon has the colour of the mark, and ✗ when it does not."
  it("shows the result of each mark of the wrong spread", () => {
    const results = checkMarks(easyBoard, coloursAt(easyBoard, wrong, -1));
    expect(results).toHaveLength(25);
    expect([results[2], results[7], results[15]]).toEqual([true, true, false]);
    expect(results.filter((result) => result !== null)).toHaveLength(3);
  });

  // Rule: "When a marked hexagon has a different colour or no colour, the spread is wrong."
  it("does not match a mark with no colour", () => {
    const colours = coloursAt(easyBoard, right, 0);
    expect([2, 7, 15].map((index) => checkMarks(easyBoard, colours)[index])).toEqual([
      false,
      false,
      false,
    ]);
    expect(isCorrect(easyBoard, colours)).toBe(false);
  });

  // Rule: "When each marked hexagon has the colour of its mark, the puzzle is solved."
  it("accepts the correct spread and refuses the wrong spread", () => {
    expect(isCorrect(easyBoard, coloursAt(easyBoard, right, -1))).toBe(true);
    expect(isCorrect(easyBoard, coloursAt(easyBoard, wrong, -1))).toBe(false);
  });

  // Rule: "A hexagon with no mark can end in any colour, or with no colour."
  it("ignores the hexagons with no mark", () => {
    const board = smallBoard(["r.", ".."]);
    expect(isCorrect(board, ["red", null, "blue", "purple"])).toBe(true);
  });
});

describe("diffuse same placement", () => {
  const swapped: Placement = { red1: 20, red2: 39, blue: 24 };
  const placed: Placement = { red1: 39, red2: 20, blue: 24 };
  const noLateRed = lateBoard("blue", hard.cells);

  it("is the same for equal placements", () => {
    expect(isSamePlacement(easyBoard, right, { ...right })).toBe(true);
  });

  it.each([
    ["the blue drop moved", wrong, right],
    ["the red drop moved", right, { red1: 0, blue: 13 }],
    ["a drop is off the board", right, { red1: 1 }],
  ])("is different when %s", (_, first, second) => {
    expect(isSamePlacement(easyBoard, first, second)).toBe(false);
  });

  // Rule: "A swap of two red drops that are both not late gives the same placement."
  it("is the same after a swap of red drops that are not late", () => {
    expect(isSamePlacement(noLateRed, placed, swapped)).toBe(true);
  });

  // Contract: "When "red1" or "red2" is late, a swap of the red drops gives a different placement."
  it.each(["red1", "red2"] as const)("is different after a swap when %s is late", (late) => {
    expect(isSamePlacement(lateBoard(late, hard.cells), placed, swapped)).toBe(false);
  });

  it("is different after a swap of a red drop and the blue drop", () => {
    expect(isSamePlacement(noLateRed, placed, { red1: 24, red2: 20, blue: 39 })).toBe(false);
  });
});

describe("diffuse data check", () => {
  it.each([
    ["easy", easy],
    ["medium", medium],
    ["hard", hard],
    ["hard with a late red2", { ...hard, late: "red2" } as const],
    ["hard with a late blue", { ...hard, late: "blue" } as const],
  ])("accepts a correct %s puzzle", (_, puzzle) => {
    expect(findPuzzleProblems(puzzle)).toEqual([]);
  });

  // Rule: "`cells` does not have the rows of its level, or a row does not have one character for each hexagon."
  // Rule: "`cells` has a character that is not in the table."
  // Rule: "`cells` does not have the walls and the marks of its level."
  // Rule: "`cells` does not have at least 1 red mark, 1 blue mark and 1 purple mark."
  it.each([
    ["a missing row", ["..r.#", "..b..", "p..#.", "....#"]],
    ["an extra row", [...easy.cells, "....."]],
    ["a short row", ["..r.#", "..b..", "....", "p..#.", "....#"]],
    ["a long row", ["..r.#", "..b..", "......", "p..#.", "....#"]],
    ["an unknown character", ["..r.#", "..b..", "..x..", "p..#.", "....#"]],
    ["2 walls", ["..r..", "..b..", ".....", "p..#.", "....#"]],
    ["4 walls", ["..r.#", "..b..", "#....", "p..#.", "....#"]],
    ["2 marks", ["..r.#", ".....", ".....", "p..#.", "....#"]],
    ["4 marks", ["..r.#", "..b..", "r....", "p..#.", "....#"]],
    ["no red mark", ["..b.#", "..b..", ".....", "p..#.", "....#"]],
    ["no blue mark", ["..r.#", "..r..", ".....", "p..#.", "....#"]],
    ["no purple mark", ["..r.#", "..b..", ".....", "r..#.", "....#"]],
  ])("refuses %s", (_, cells) => {
    expect(findPuzzleProblems({ ...easy, cells })).not.toEqual([]);
  });

  // Rule: "An easy or a medium puzzle has `late`."
  it.each([
    ["easy", easy],
    ["medium", medium],
  ])("refuses an %s puzzle with a late drop", (_, puzzle) => {
    expect(findPuzzleProblems({ ...puzzle, late: "blue" })).not.toEqual([]);
  });

  // Rule: "A hard puzzle has no `late`, or `late` is not `"red1"`, `"red2"` or `"blue"`."
  it("refuses a hard puzzle with no late drop", () => {
    const { late: _late, ...noLate } = hard;
    expect(findPuzzleProblems(noLate)).not.toEqual([]);
  });

  it("refuses a hard puzzle with an unknown late drop", () => {
    expect(findPuzzleProblems({ ...hard, late: "red" as DropId })).not.toEqual([]);
  });
});
