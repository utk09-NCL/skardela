/* oxlint-disable max-lines, max-lines-per-function -- one file holds all rule tests of this module. */
import { describe, expect, it } from "vitest";
import example from "./examples/burrow-0000.json";
import {
  actionOf,
  applyInput,
  initialState,
  isSolved,
  lastDug,
  molesOf,
  scoreOf,
  startPlay,
  transition,
  viewOf,
  type GameEvent,
  type GameState,
  type Play,
} from "./machine";
import type { BurrowPuzzle } from "./puzzle";

// The example is the rules.md example: easy, moles at row 2, column 5 (10) and row 6, column 2 (31).
const easy = example as BurrowPuzzle;

// A small board: moles at 0 and 8, a rock at 4. The index is row × 3 + column.
//   M . .
//   . # .
//   . . M
const small: BurrowPuzzle = { ...easy, board: ["M..", ".#.", "..M"] };

// This helper applies the events one after the other, as "useReducer" does.
function play(state: GameState, events: readonly GameEvent[]): GameState {
  return events.reduce((current, event) => transition(current, event), state);
}

const select = (index: number): GameEvent => ({ type: "select", index });
const mark = (index: number): GameEvent => ({ type: "mark", index });
const dig: GameEvent = { type: "mode", mode: "dig" };
const markMode: GameEvent = { type: "mode", mode: "mark" };

describe("burrow machine start", () => {
  // Rule: "At the start, each square that is not a rock is not dug... Moles: 0 of 2. Empty digs: 0."
  it("starts with no dug square, no ×, dig mode and no move", () => {
    const state = initialState(easy);
    expect(state.digs).toEqual([]);
    expect(state.marks.some(Boolean)).toBe(false);
    expect(state.mode).toBe("dig");
    expect(state.moves).toEqual([]);
    expect(molesOf(state)).toEqual({ found: 0, total: 2 });
    expect(scoreOf(state)).toBe(0);
    expect(isSolved(state)).toBe(false);
    expect(lastDug(state)).toBeNull();
  });

  // Rule: "The player does not see a mole until the player digs its square."
  it("shows a mole that is not found as not dug", () => {
    const state = initialState(easy);
    expect(viewOf(state, 10)).toEqual({ kind: "notDug", isMarked: false });
    expect(viewOf(state, 0)).toEqual({ kind: "notDug", isMarked: false });
  });

  // Rule: "The board shows the rocks" at the start.
  it("shows a rock at the start", () => {
    expect(viewOf(initialState(small), 4)).toEqual({ kind: "rock" });
  });

  // Rule: "Restart puts each square back to not dug..." (the page makes a new state).
  it("makes the same state again from the same puzzle", () => {
    const used = play(initialState(easy), [select(14), markMode, select(15)]);
    expect(initialState(easy)).not.toEqual(used);
    expect(initialState(easy)).toEqual(initialState(easy));
  });

  it("starts a play with no notice", () => {
    const start = startPlay(easy);
    expect(start.notice).toBeNull();
    expect(start.game).toEqual(initialState(easy));
  });
});

describe("burrow dig", () => {
  // Rule: "A dig on a square with no mole shows a number: the steps from this square to the nearest mole."
  it("shows the steps on a dug square with no mole", () => {
    const state = transition(initialState(easy), select(14));
    expect(viewOf(state, 14)).toEqual({ kind: "dug", steps: 3 });
    expect(state.digs).toEqual([14]);
    expect(state.moves).toEqual([{ type: "dig", index: 14, steps: 3 }]);
  });

  // Rule: "A dig on the square of a mole finds the mole. The square shows the mole, not a number."
  it("finds a mole", () => {
    const state = transition(initialState(easy), select(10));
    expect(viewOf(state, 10)).toEqual({ kind: "mole" });
    expect(molesOf(state)).toEqual({ found: 1, total: 2 });
    expect(state.moves).toEqual([{ type: "dig", index: 10, steps: 0 }]);
  });

  // Rule: "The last dug square has a ring."
  it("tells the last dug square", () => {
    const state = play(initialState(easy), [select(14), select(5)]);
    expect(lastDug(state)).toBe(5);
    expect(state.digs).toEqual([14, 5]);
  });

  // Rule: "The last dug square has a ring." A mole is dug too.
  it("tells a found mole as the last dug square", () => {
    const state = play(initialState(easy), [select(14), select(10)]);
    expect(lastDug(state)).toBe(10);
  });

  // Rule: "The number counts all moles, also the moles that the player found. Thus the number on a dug square never changes."
  it("keeps the number of a dug square after a mole is found", () => {
    const state = play(initialState(easy), [select(9), select(10)]);
    expect(viewOf(state, 9)).toEqual({ kind: "dug", steps: 1 });
    const before = play(initialState(easy), [select(3)]);
    const after = play(before, [select(10)]);
    expect(viewOf(after, 3)).toEqual(viewOf(before, 3));
    expect(viewOf(after, 3)).toEqual({ kind: "dug", steps: 2 });
  });

  // Rule: "Steps go across and up or down, never diagonally."
  it("counts a diagonal neighbour of a mole as 2 steps", () => {
    const state = transition(initialState(easy), select(10 + 6 + 1));
    expect(viewOf(state, 17)).toEqual({ kind: "dug", steps: 2 });
  });

  // Rule: "The steps count across a rock, as across each other square."
  it("counts across a rock", () => {
    // Square 5 is row 2, column 3 of the small board... a rock at 4 lies between the moles at 0 and 8.
    const state = transition(initialState(small), select(5));
    expect(viewOf(state, 5)).toEqual({ kind: "dug", steps: 1 });
    const corner = transition(initialState(small), select(2));
    expect(viewOf(corner, 2)).toEqual({ kind: "dug", steps: 2 });
  });
});

describe("burrow score", () => {
  // Rule: "A dig that does not find a mole is an empty dig." and "Score: each empty dig."
  it("adds 1 for each empty dig", () => {
    let state = initialState(easy);
    state = transition(state, select(14));
    expect(scoreOf(state)).toBe(1);
    state = transition(state, select(5));
    expect(scoreOf(state)).toBe(2);
  });

  // Rule: "Score: each empty dig. 0 is a perfect solve." A dig on a mole is not empty.
  it("does not add for a dig that finds a mole", () => {
    const state = play(initialState(easy), [select(10), select(31)]);
    expect(scoreOf(state)).toBe(0);
    expect(isSolved(state)).toBe(true);
  });

  // Rule: "A mark does not change the score."
  it("does not add for a mark or an unmark", () => {
    let state = initialState(easy);
    state = transition(state, mark(14));
    expect(scoreOf(state)).toBe(0);
    state = transition(state, mark(14));
    expect(scoreOf(state)).toBe(0);
    state = play(state, [markMode, select(14), select(14)]);
    expect(scoreOf(state)).toBe(0);
  });

  // Rule: "A mark does not change the score." A change of mode does not count either.
  it("does not add for a change of mode", () => {
    expect(scoreOf(play(initialState(easy), [markMode, dig]))).toBe(0);
  });

  // Rule: "In each mode, a select on a dug square or a found mole does nothing and does not count."
  it("does not add for a select on a dug square or a found mole", () => {
    let state = play(initialState(easy), [select(14), select(10)]);
    expect(scoreOf(state)).toBe(1);
    state = play(state, [select(14), select(10), markMode, select(14), select(10)]);
    expect(scoreOf(state)).toBe(1);
  });

  // Rule: "In each mode, a select on a rock does nothing and does not count."
  it("does not add for a select on a rock", () => {
    expect(scoreOf(play(initialState(small), [select(4), markMode, select(4)]))).toBe(0);
  });

  // Rule: "In dig mode, a select on a marked square does nothing and does not count."
  it("does not add for a dig on a marked square", () => {
    expect(scoreOf(play(initialState(easy), [mark(14), select(14)]))).toBe(0);
  });

  // Rule: "The board shows the found moles and the empty digs" - an unmarked square is dug again.
  it("adds for a dig after the × is removed", () => {
    expect(scoreOf(play(initialState(easy), [mark(14), mark(14), select(14)]))).toBe(1);
  });
});

describe("burrow mark", () => {
  // Rule: "In mark mode, select a square that is not dug to put a × on it, or to remove its ×."
  it("puts and removes a × with a select in mark mode", () => {
    let state = play(initialState(easy), [markMode, select(15)]);
    expect(viewOf(state, 15)).toEqual({ kind: "notDug", isMarked: true });
    expect(state.digs).toEqual([]);
    state = transition(state, select(15));
    expect(viewOf(state, 15)).toEqual({ kind: "notDug", isMarked: false });
  });

  // Rule: "A mark is not a dig."
  it("does not dig a square when it marks it", () => {
    const state = play(initialState(easy), [markMode, select(10)]);
    expect(state.digs).toEqual([]);
    expect(molesOf(state).found).toBe(0);
    expect(viewOf(state, 10)).toEqual({ kind: "notDug", isMarked: true });
  });

  // Rule: "X puts a × on the square with the focus, or removes it, in each mode."
  it("puts and removes a × with a mark event in dig mode", () => {
    let state = transition(initialState(easy), mark(15));
    expect(state.mode).toBe("dig");
    expect(viewOf(state, 15)).toEqual({ kind: "notDug", isMarked: true });
    state = transition(state, mark(15));
    expect(viewOf(state, 15)).toEqual({ kind: "notDug", isMarked: false });
  });

  it("puts and removes a × with a mark event in mark mode", () => {
    let state = play(initialState(easy), [markMode, mark(15)]);
    expect(viewOf(state, 15)).toEqual({ kind: "notDug", isMarked: true });
    state = transition(state, mark(15));
    expect(viewOf(state, 15)).toEqual({ kind: "notDug", isMarked: false });
  });

  // Rule: "A mark stays until the player removes it. A dig on a different square does not change it."
  it("keeps a × after a dig on a different square", () => {
    const state = play(initialState(easy), [mark(15), select(14), select(5)]);
    expect(viewOf(state, 15)).toEqual({ kind: "notDug", isMarked: true });
  });

  it("keeps a × after a change of mode", () => {
    const state = play(initialState(easy), [mark(15), markMode, dig]);
    expect(viewOf(state, 15)).toEqual({ kind: "notDug", isMarked: true });
  });

  // Rule: "A mark stays until the player removes it." A × can be on a square with a mole.
  it("puts a × on a square with a mole that is not found", () => {
    const state = transition(initialState(easy), mark(10));
    expect(viewOf(state, 10)).toEqual({ kind: "notDug", isMarked: true });
  });

  // Rule: moves - a mark adds a "mark" move with the new state of the ×.
  it("logs the mark moves", () => {
    const state = play(initialState(easy), [mark(15), mark(15)]);
    expect(state.moves).toEqual([
      { type: "mark", index: 15, isMarked: true },
      { type: "mark", index: 15, isMarked: false },
    ]);
  });
});

describe("burrow mode", () => {
  // Rule: "At the start, the mode is "Dig"." and "two buttons select the mode".
  it("changes the mode and logs the change", () => {
    const state = transition(initialState(easy), markMode);
    expect(state.mode).toBe("mark");
    expect(state.moves).toEqual([{ type: "mode", mode: "mark" }]);
    expect(transition(state, dig).mode).toBe("dig");
  });

  it("does not change digs or ×", () => {
    const before = play(initialState(easy), [select(14), mark(15)]);
    const after = transition(before, markMode);
    expect(after.digs).toEqual(before.digs);
    expect(after.marks).toEqual(before.marks);
  });

  it("gives the same state for the same mode", () => {
    const state = initialState(easy);
    expect(transition(state, dig)).toBe(state);
    const markState = transition(state, markMode);
    expect(transition(markState, markMode)).toBe(markState);
  });

  // Rule: "Enter or Space does the action of the selected mode on the square with the focus."
  it("does the action of the mode on a select", () => {
    const state = initialState(easy);
    expect(actionOf(state, { type: "select", index: 14 })).toBe("dig");
    expect(actionOf(transition(state, markMode), { type: "select", index: 14 })).toBe("mark");
  });
});

describe("burrow edge cases", () => {
  // Rule: "In each mode, a select on a dug square or a found mole does nothing and does not count. The status says "This square is dug.""
  it("does nothing on a select of a dug square in each mode", () => {
    const state = transition(initialState(easy), select(14));
    expect(actionOf(state, { type: "select", index: 14 })).toBe("dug");
    expect(transition(state, select(14))).toBe(state);
    const markState = transition(state, markMode);
    expect(actionOf(markState, { type: "select", index: 14 })).toBe("dug");
    expect(transition(markState, select(14))).toBe(markState);
  });

  it("does nothing on a select of a found mole in each mode", () => {
    const state = transition(initialState(easy), select(10));
    expect(actionOf(state, { type: "select", index: 10 })).toBe("dug");
    expect(transition(state, select(10))).toBe(state);
    const markState = transition(state, markMode);
    expect(actionOf(markState, { type: "select", index: 10 })).toBe("dug");
    expect(transition(markState, select(10))).toBe(markState);
  });

  // Rule: "In each mode, a select or an X on a dug square or a found mole does nothing and does not count."
  it("does nothing on a mark event of a dug square or a found mole", () => {
    const state = play(initialState(easy), [select(14), select(10)]);
    expect(actionOf(state, { type: "mark", index: 14 })).toBe("dug");
    expect(actionOf(state, { type: "mark", index: 10 })).toBe("dug");
    expect(transition(state, mark(14))).toBe(state);
    expect(transition(state, mark(10))).toBe(state);
  });

  // Rule: "In each mode, a select on a rock does nothing and does not count. The status says "This square is a rock.""
  it("does nothing on a select of a rock in each mode", () => {
    const state = initialState(small);
    expect(actionOf(state, { type: "select", index: 4 })).toBe("rock");
    expect(transition(state, select(4))).toBe(state);
    const markState = transition(state, markMode);
    expect(actionOf(markState, { type: "select", index: 4 })).toBe("rock");
    expect(transition(markState, select(4))).toBe(markState);
  });

  // Rule: "In each mode, a select or an X on a rock does nothing and does not count."
  it("does nothing on a mark event of a rock", () => {
    const state = initialState(small);
    expect(actionOf(state, { type: "mark", index: 4 })).toBe("rock");
    expect(transition(state, mark(4))).toBe(state);
  });

  // Rule: "In dig mode, a select on a marked square does nothing and does not count. The status says "Remove the × to dig this square.""
  it("does nothing on a dig of a marked square", () => {
    const state = transition(initialState(easy), mark(15));
    expect(actionOf(state, { type: "select", index: 15 })).toBe("marked");
    expect(transition(state, select(15))).toBe(state);
  });

  // Rule: "In mark mode, select a square that is not dug to put a × on it, or to remove its ×."
  it("removes a × with a select in mark mode", () => {
    const state = play(initialState(easy), [mark(15), markMode]);
    expect(actionOf(state, { type: "select", index: 15 })).toBe("unmark");
  });

  it("gives the actions mark and unmark for a mark event", () => {
    const state = initialState(easy);
    expect(actionOf(state, { type: "mark", index: 15 })).toBe("mark");
    expect(actionOf(transition(state, mark(15)), { type: "mark", index: 15 })).toBe("unmark");
  });

  // Rule: "Two moles can be on squares next to each other."
  it("solves a board with two moles next to each other", () => {
    const pair: BurrowPuzzle = { ...easy, board: ["MM..", "....", "....", "...."] };
    const state = play(initialState(pair), [select(0)]);
    expect(isSolved(state)).toBe(false);
    expect(isSolved(transition(state, select(1)))).toBe(true);
  });

  // Rule: "There is no undo and no hint" - the events are only select, mark and mode.
  it("ignores an index that is not a square", () => {
    const state = initialState(easy);
    expect(actionOf(state, { type: "select", index: -1 })).toBe("ignored");
    expect(actionOf(state, { type: "select", index: 36 })).toBe("ignored");
    expect(actionOf(state, { type: "mark", index: 99 })).toBe("ignored");
    expect(transition(state, select(-1))).toBe(state);
    expect(transition(state, select(36))).toBe(state);
    expect(transition(state, mark(99))).toBe(state);
  });

  // Rule: "A number is always 1 or more, because the square of a mole shows the mole."
  // Rule: "After the solve, the game ignores all digs and marks." Thus the test digs the moles 10 and 31 last.
  it("shows a number of 1 or more on each dug square", () => {
    const moles = [10, 31];
    const squares = Array.from({ length: 36 }, (_, index) => index);
    const order = [...squares.filter((index) => !moles.includes(index)), ...moles];
    let state = initialState(easy);
    for (const index of order) state = transition(state, select(index));
    const views = state.digs.map((index) => viewOf(state, index));
    const dugViews = views.filter((view) => view.kind === "dug");
    expect(dugViews).toHaveLength(34);
    expect(views.filter((view) => view.kind === "mole")).toHaveLength(2);
    expect(Math.min(...dugViews.map((view) => view.steps))).toBeGreaterThanOrEqual(1);
  });
});

describe("burrow solve", () => {
  // Rule: "The puzzle is solved when the player has found all moles."
  it("is solved after the last mole", () => {
    const state = play(initialState(small), [select(0)]);
    expect(isSolved(state)).toBe(false);
    expect(isSolved(transition(state, select(8)))).toBe(true);
  });

  // Rule: "The game checks the board after each dig." Other squares may stay not dug.
  it("is solved with squares that are not dug", () => {
    const state = play(initialState(small), [select(0), select(8)]);
    expect(isSolved(state)).toBe(true);
    expect(state.digs).toEqual([0, 8]);
    expect(molesOf(state)).toEqual({ found: 2, total: 2 });
  });

  // Rule: "The puzzle is solved when the player has found all moles." A × does not find a mole.
  it("is not solved when moles have only a ×", () => {
    expect(isSolved(play(initialState(small), [mark(0), mark(8)]))).toBe(false);
  });

  // Rule: "After the solve, the game ignores all digs and marks."
  it("ignores each square event after the solve", () => {
    const state = play(initialState(small), [select(0), select(8)]);
    for (const index of [0, 1, 2, 4, 5, 8]) {
      expect(actionOf(state, { type: "select", index })).toBe("ignored");
      expect(actionOf(state, { type: "mark", index })).toBe("ignored");
      expect(transition(state, select(index))).toBe(state);
      expect(transition(state, mark(index))).toBe(state);
    }
    const markState = { ...state, mode: "mark" as const };
    expect(transition(markState, select(1))).toBe(markState);
  });

  // Rule: "After the solve, the game ignores all digs and marks." A change of mode is ignored too.
  it("ignores a change of mode after the solve", () => {
    const state = play(initialState(small), [select(0), select(8)]);
    expect(transition(state, markMode)).toBe(state);
  });

  // Rule: "The status says "You found all moles with 4 empty digs."" - the score at the solve.
  it("keeps the score at the solve", () => {
    const state = play(initialState(small), [select(1), select(0), select(8)]);
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(1);
  });
});

describe("burrow example", () => {
  // Rule: "## Example" - the nine steps of the example, with the wrong step 6.
  it("plays the nine steps of the example", () => {
    let state = initialState(easy);
    expect(molesOf(state)).toEqual({ found: 0, total: 2 });
    expect(scoreOf(state)).toBe(0);

    // Step 1: dig row 3, column 3. It shows 3.
    state = transition(state, select(14));
    expect(viewOf(state, 14)).toEqual({ kind: "dug", steps: 3 });
    expect(scoreOf(state)).toBe(1);

    // Step 2: select the same square again. Nothing changes.
    const same = transition(state, select(14));
    expect(same).toBe(state);
    expect(actionOf(state, { type: "select", index: 14 })).toBe("dug");
    expect(scoreOf(state)).toBe(1);

    // Step 3: "Mark ×", then row 3, column 4.
    state = play(state, [markMode, select(15)]);
    expect(viewOf(state, 15)).toEqual({ kind: "notDug", isMarked: true });
    expect(scoreOf(state)).toBe(1);

    // Step 4: "Dig", then row 3, column 4. Nothing changes.
    state = transition(state, dig);
    expect(actionOf(state, { type: "select", index: 15 })).toBe("marked");
    expect(transition(state, select(15))).toBe(state);
    expect(scoreOf(state)).toBe(1);

    // Step 5: dig row 1, column 6. It shows 2.
    state = transition(state, select(5));
    expect(viewOf(state, 5)).toEqual({ kind: "dug", steps: 2 });
    expect(scoreOf(state)).toBe(2);

    // Step 6 (wrong): dig row 1, column 4. It has no mole and shows 2.
    state = transition(state, select(3));
    expect(viewOf(state, 3)).toEqual({ kind: "dug", steps: 2 });
    expect(scoreOf(state)).toBe(3);
    expect(molesOf(state).found).toBe(0);

    // Step 7: dig row 2, column 5. It is a mole.
    state = transition(state, select(10));
    expect(viewOf(state, 10)).toEqual({ kind: "mole" });
    expect(molesOf(state)).toEqual({ found: 1, total: 2 });
    expect(scoreOf(state)).toBe(3);
    expect(isSolved(state)).toBe(false);

    // Step 8: dig row 5, column 2. It shows 1.
    state = transition(state, select(25));
    expect(viewOf(state, 25)).toEqual({ kind: "dug", steps: 1 });
    expect(scoreOf(state)).toBe(4);

    // Step 9: dig row 6, column 2. It is the last mole.
    state = transition(state, select(31));
    expect(viewOf(state, 31)).toEqual({ kind: "mole" });
    expect(molesOf(state)).toEqual({ found: 2, total: 2 });
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(4);
    expect(lastDug(state)).toBe(31);

    // The × of step 3 stays to the end.
    expect(viewOf(state, 15)).toEqual({ kind: "notDug", isMarked: true });
  });

  // Rule: "A new move goes at the end, and no move changes after that."
  it("logs the moves in order", () => {
    const state = play(initialState(easy), [select(14), markMode, select(15), dig]);
    expect(state.moves).toEqual([
      { type: "dig", index: 14, steps: 3 },
      { type: "mode", mode: "mark" },
      { type: "mark", index: 15, isMarked: true },
      { type: "mode", mode: "dig" },
    ]);
  });
});

describe("burrow transition purity", () => {
  it("does not change the state that it gets", () => {
    const state = initialState(easy);
    const copy = structuredClone(state);
    transition(state, select(14));
    transition(state, mark(15));
    transition(state, markMode);
    expect(state).toEqual(copy);
  });
});

const input = (current: Play, ...events: GameEvent[]): Play =>
  events.reduce((current2, event) => applyInput(current2, event), current);

describe("burrow applyInput", () => {
  it("gives the new game and no notice for an event that changes the game", () => {
    const next = applyInput(startPlay(easy), select(14));
    expect(next.notice).toBeNull();
    expect(next.game).toEqual(transition(initialState(easy), select(14)));
  });

  // Rule: "The status says "This square is dug.""
  // Rule: "In each mode, a select or an X on a dug square or a found mole does nothing and does not count."
  // Thus the game after the second select is the same object as the game before it.
  it("keeps the notice dug for a select of a dug square", () => {
    const dug = applyInput(startPlay(easy), select(14));
    const next = applyInput(dug, select(14));
    expect(next.notice).toBe("dug");
    expect(next.game).toBe(dug.game);
  });

  // Rule: "The status says "This square is a rock.""
  // Rule: "In each mode, a select or an X on a rock does nothing and does not count."
  // Thus the game after the select is the same object as the game before it.
  it("keeps the notice rock for a select of a rock", () => {
    const start = startPlay(small);
    const next = applyInput(start, select(4));
    expect(next.notice).toBe("rock");
    expect(next.game).toBe(start.game);
  });

  // Rule: "The status says "Remove the × to dig this square.""
  it("keeps the notice marked for a dig of a marked square", () => {
    const next = input(startPlay(easy), mark(15), select(15));
    expect(next.notice).toBe("marked");
  });

  it("gives the same object for the same notice again", () => {
    const first = input(startPlay(easy), select(14), select(14));
    expect(applyInput(first, select(14))).toBe(first);
  });

  it("changes the notice for a different notice", () => {
    const dugNotice = input(startPlay(small), select(0), select(0));
    expect(dugNotice.notice).toBe("dug");
    expect(applyInput(dugNotice, select(4)).notice).toBe("rock");
  });

  it("removes the notice after an event that changes the game", () => {
    const withNotice = input(startPlay(easy), select(14), select(14));
    expect(applyInput(withNotice, select(5)).notice).toBeNull();
    expect(applyInput(withNotice, markMode).notice).toBeNull();
    expect(applyInput(withNotice, mark(15)).notice).toBeNull();
  });

  it("gives the same object for a mode event that does not change the game", () => {
    const start = startPlay(easy);
    expect(applyInput(start, dig)).toBe(start);
  });

  it("gives the same object for a square event after the solve", () => {
    const solved = input(startPlay(small), select(0), select(8));
    expect(applyInput(solved, select(1))).toBe(solved);
    expect(applyInput(solved, mark(1))).toBe(solved);
  });

  it("gives the same object for an index that is not a square", () => {
    const start = startPlay(easy);
    expect(applyInput(start, select(99))).toBe(start);
  });
});
