// oxlint-disable max-lines, max-lines-per-function -- a rule test file has one describe block for each group of rules
import { describe, expect, it } from "vitest";
import { deepFreeze } from "../../../test/deep-freeze";
import example from "./examples/diffuse-0000.json";
import {
  actionOf,
  applyInput,
  coloursOf,
  dropAt,
  initialState,
  isSolved,
  phaseOf,
  placementOf,
  resultsOf,
  scoreOf,
  startPlay,
  transition,
  turnOf,
  type DiffuseInput,
  type GameEvent,
  type GameState,
  type Play,
} from "./machine";
import type { DiffusePuzzle, DropId } from "./puzzle";
import type { Colour, Colours } from "./rules-check";

// The example of "rules.md". In the code, row 1, hexagon 2 is index 1 and row 2, hexagon 4 is index 8.
const easy = example as DiffusePuzzle;

// Walls and drops in row 1 close in the drops, thus a spread changes no hexagon.
const closed: DiffusePuzzle = { ...easy, cells: ["..#", "##r", "bp."] };

// The purple mark at index 15 is between walls, thus each spread is wrong.
const hardWrong: DiffusePuzzle = {
  ...easy,
  difficulty: "hard",
  late: "blue",
  cells: ["....", "....", "..##", "..#p"],
};

// Turn 1 changes no hexagon, because the late drop "red2" is the only drop that can spread.
const hardLate: DiffusePuzzle = {
  ...easy,
  difficulty: "hard",
  late: "red2",
  cells: ["..#", "##.", "r.."],
};

// This helper applies the events one after the other, as "useReducer" does.
function play(state: GameState, events: readonly GameEvent[]): GameState {
  return events.reduce((current, event) => transition(current, event), state);
}

const select = (index: number): GameEvent => ({ type: "select", index });
const key = (drop: DropId): GameEvent => ({ type: "drop", drop });
const put = (index: number, drop: DropId): GameEvent[] => [select(index), key(drop)];
const undo: GameEvent = { type: "undo" };
const spread: GameEvent = { type: "spread" };
const next: GameEvent = { type: "next" };
// A spread and more "next" events than a board has turns. The game ignores each extra "next".
const fullSpread: GameEvent[] = [spread, ...Array.from({ length: 60 }, () => next)];

const start = (): GameState => initialState(easy);
const placed = (): GameState => play(start(), [...put(1, "red1"), ...put(8, "blue")]);
const spreading = (): GameState => play(placed(), [spread]);
const wrongSpread = (): GameState => play(placed(), fullSpread);
const solved = (): GameState => play(wrongSpread(), [...put(13, "blue"), ...fullSpread]);

// The letter of each colour, as in the boards of "## Example".
const letters = new Map<Colour | null, string>([
  [null, "."],
  ["red", "r"],
  ["blue", "b"],
  ["purple", "p"],
]);

const textOf = (colours: Colours): string => colours.map((colour) => letters.get(colour)).join("");

const noColours = (length: number) => Array.from({ length }, () => null);

describe("diffuse machine start", () => {
  // Rule: "At the start, no hexagon has a colour, no hexagon is selected, and no drop is on the board."
  // Rule: "The board shows "Turn: 0. Wrong spreads: 0.""
  it("starts with an empty board", () => {
    const state = initialState(deepFreeze(easy));
    expect(state.selected).toBeNull();
    expect(state.changes).toEqual([]);
    expect(state.moves).toEqual([]);
    expect(state.spread).toBeNull();
    expect(placementOf(state)).toEqual({});
    expect(coloursOf(state)).toEqual(noColours(25));
    expect(resultsOf(state)).toEqual(noColours(25));
    expect(turnOf(state)).toBe(0);
    expect(scoreOf(state)).toBe(0);
    expect(phaseOf(state)).toBe("placing");
    expect(isSolved(state)).toBe(false);
    expect(actionOf(state, undo)).toEqual({ type: "no-change" });
  });

  it("gives a play with no notice", () => {
    expect(startPlay(easy)).toEqual({ game: start(), notice: null });
  });
});

describe("diffuse machine select", () => {
  // Rule: "A select of a hexagon always works ... It changes no drop, no colour, no score"
  // Rule: "The focus can go to each hexagon, also to a wall and to a marked hexagon."
  it.each([
    ["an empty hexagon", 0],
    ["a wall", 4],
    ["a marked hexagon", 2],
  ])("selects %s", (_, index) => {
    const state = transition(start(), select(index));
    expect(state).toEqual({ ...start(), selected: index });
  });

  // Rule: "A second select of the selected hexagon does nothing. The hexagon stays selected."
  it("ignores a second select of the selected hexagon", () => {
    const state = play(start(), [select(3)]);
    expect(actionOf(state, select(3))).toBe("ignored");
    expect(transition(state, select(3))).toBe(state);
  });

  // Contract: ""ignored": ... "select" ... of an index that is not a hexagon"
  it.each([-1, 25, 0.5])("ignores a select of the index %s", (index) => {
    const state = start();
    expect(transition(state, select(index))).toBe(state);
  });

  // Rule: "A select of a hexagon always works, also during the spread and after the solve."
  it.each([
    ["during the spread", spreading],
    ["after a wrong spread", wrongSpread],
    ["after the solve", solved],
  ])("selects a hexagon %s and changes nothing else", (_, make) => {
    const before = make();
    expect(actionOf(before, select(0))).toBe("change");
    expect(transition(before, select(0))).toEqual({ ...before, selected: 0 });
  });
});

describe("diffuse machine drop", () => {
  // Rule: "Select an empty hexagon with no mark, then the key of a drop. The drop goes on that hexagon."
  // Rule: "After a drop key, the hexagon stays selected."
  it("puts a drop on the selected hexagon", () => {
    const state = play(start(), put(1, "red1"));
    expect(placementOf(state)).toEqual({ red1: 1 });
    expect(dropAt(state, 1)).toBe("red1");
    expect(dropAt(state, 0)).toBeNull();
    expect(state.selected).toBe(1);
    expect(state.changes).toEqual([{ drop: "red1", from: null, to: 1 }]);
    expect(state.moves).toEqual([{ type: "drop", drop: "red1", from: null, to: 1 }]);
    // A drop has no colour on the board before a spread.
    expect(coloursOf(state)).toEqual(noColours(25));
  });

  // Rule: "A drop that is already on the board moves to the new hexagon."
  it("moves a drop that is on the board", () => {
    const state = play(start(), [...put(1, "red1"), ...put(6, "red1")]);
    expect(placementOf(state)).toEqual({ red1: 6 });
    expect(dropAt(state, 1)).toBeNull();
    expect(state.moves.at(-1)).toEqual({ type: "drop", drop: "red1", from: 1, to: 6 });
  });

  // Rule: "A drop key on the hexagon of the same drop takes the drop off the board."
  it("takes a drop off the board", () => {
    const state = play(start(), [...put(1, "red1"), key("red1")]);
    expect(placementOf(state)).toEqual({});
    expect(dropAt(state, 1)).toBeNull();
    expect(state.selected).toBe(1);
    expect(state.moves.at(-1)).toEqual({ type: "drop", drop: "red1", from: 1, to: null });
  });

  // Rule: "A hexagon holds one drop at most."
  // Rule: "A drop key on a hexagon with a different drop does nothing and does not count."
  it.each([
    ["no selected hexagon", [], "red1", { type: "no-hexagon" }],
    ["a wall", [select(18)], "blue", { type: "wall" }],
    ["a red mark", [select(2)], "red1", { type: "mark" }],
    ["a blue mark", [select(7)], "red1", { type: "mark" }],
    ["a purple mark", [select(15)], "blue", { type: "mark" }],
    ["a different drop", put(1, "blue"), "red1", { type: "taken", drop: "blue" }],
  ] as const)("does nothing with %s", (_, events, drop, notice) => {
    const before = play(start(), events);
    expect(actionOf(before, key(drop))).toEqual(notice);
    expect(transition(before, key(drop))).toBe(before);
  });

  // Rule: "This hexagon has red drop 1." (hard)
  it("tells that the other red drop is on the hexagon", () => {
    const state = play(initialState(hardWrong), put(0, "red1"));
    expect(actionOf(state, key("red2"))).toEqual({ type: "taken", drop: "red1" });
  });

  // Contract: ""ignored": ... "drop" with a drop that the level does not have."
  it("ignores a drop that the level does not have", () => {
    const state = play(start(), [select(0)]);
    expect(actionOf(state, key("red2"))).toBe("ignored");
    expect(transition(state, key("red2"))).toBe(state);
  });

  // Rule: "After a wrong spread ... The next change of a drop, or "Undo", clears them."
  it.each([
    ["a move", put(13, "blue")],
    ["a take off", [select(8), key("blue")]],
    ["an undo", [undo]],
  ])("clears the colours and the results after %s", (_, events) => {
    const state = play(wrongSpread(), events);
    expect(state.spread).toBeNull();
    expect(phaseOf(state)).toBe("placing");
    expect(turnOf(state)).toBe(0);
    expect(coloursOf(state)).toEqual(noColours(25));
    expect(resultsOf(state)).toEqual(noColours(25));
    expect(scoreOf(state)).toBe(1);
  });

  // Rule: "After a wrong spread, the colours and the ✓ and ✗ of the marks stay."
  it.each([
    ["a select", [select(0)]],
    ["a drop key on a wall", [select(4), key("blue")]],
  ])("keeps the colours after %s", (_, events) => {
    const before = wrongSpread();
    const state = play(before, events);
    expect(coloursOf(state)).toEqual(coloursOf(before));
    expect(resultsOf(state)).toEqual(resultsOf(before));
    expect(turnOf(state)).toBe(4);
  });
});

describe("diffuse machine undo", () => {
  // Rule: ""Undo" takes back the last put, move or take off of a drop, one at a time."
  it("takes back a put, a move and a take off, one at a time", () => {
    const takenOff = play(start(), [...put(1, "red1"), ...put(6, "red1"), key("red1")]);
    const first = transition(takenOff, undo);
    expect(placementOf(first)).toEqual({ red1: 6 });
    expect(first.moves.at(-1)).toEqual({ type: "undo", drop: "red1", from: null, to: 6 });
    const second = transition(first, undo);
    expect(placementOf(second)).toEqual({ red1: 1 });
    expect(second.moves.at(-1)).toEqual({ type: "undo", drop: "red1", from: 6, to: 1 });
    const third = transition(second, undo);
    expect(placementOf(third)).toEqual({});
    expect(third.moves.at(-1)).toEqual({ type: "undo", drop: "red1", from: 1, to: null });
    expect(third.changes).toEqual([]);
  });

  // Rule: ""Undo" with no change of a drop does nothing."
  it.each([
    ["at the start", []],
    ["after a select only", [select(1)]],
    ["after each change is taken back", [...put(1, "red1"), undo]],
  ])("does nothing %s", (_, events) => {
    const before = play(start(), events);
    expect(actionOf(before, undo)).toEqual({ type: "no-change" });
    expect(transition(before, undo)).toBe(before);
  });

  // Rule: "After a wrong spread, one "Undo" clears the colours and takes back the last change."
  it("takes back the last change with one undo after a wrong spread", () => {
    const state = play(wrongSpread(), [undo]);
    expect(placementOf(state)).toEqual({ red1: 1 });
    expect(state.spread).toBeNull();
  });
});

describe("diffuse machine selection after undo and spread", () => {
  // Index 0 has no drop, thus a change of the selection to a drop shows.
  // Rule: "After "Undo" and after "Spread", the hexagon stays selected."
  it.each([
    ["before a spread", placed],
    ["after a wrong spread", wrongSpread],
  ])("keeps the selection after an undo %s", (_, make) => {
    const state = play(make(), [select(0), undo]);
    expect(state.moves.at(-1)?.type).toBe("undo");
    expect(state.selected).toBe(0);
  });

  // Rule: "After "Undo" and after "Spread", the hexagon stays selected."
  it("keeps the selection when a spread starts", () => {
    const state = play(placed(), [select(0), spread]);
    expect(phaseOf(state)).toBe("spreading");
    expect(state.selected).toBe(0);
  });

  // Rule: "After "Undo" and after "Spread", the hexagon stays selected."
  it("keeps the selection when a wrong spread stops", () => {
    const state = play(placed(), [select(0), ...fullSpread]);
    expect(phaseOf(state)).toBe("wrong");
    expect(state.selected).toBe(0);
  });

  // Rule: "After "Undo" and after "Spread", the hexagon stays selected."
  it("keeps the selection when the spread solves the puzzle", () => {
    const state = play(start(), [...put(1, "red1"), ...put(13, "blue"), select(0), ...fullSpread]);
    expect(phaseOf(state)).toBe("solved");
    expect(state.selected).toBe(0);
  });
});

describe("diffuse machine spread", () => {
  // Rule: "Select "Spread" when all drops are on the board."
  // Rule: ""Spread" before all drops are on the board does nothing and does not count."
  // Rule: "When two or more drops are not on the board, the status names the first one in the order of the keys."
  it.each([
    ["no drop is", [], "red1"],
    ["only the blue drop is", put(8, "blue"), "red1"],
    ["only the red drop is", put(1, "red1"), "blue"],
  ] as const)("does not start when %s on the board", (_, events, drop) => {
    const before = play(start(), events);
    expect(actionOf(before, spread)).toEqual({ type: "missing", drop });
    expect(transition(before, spread)).toBe(before);
    expect(scoreOf(before)).toBe(0);
  });

  it.each([
    ["red drop 1", [], "red1"],
    ["red drop 2", put(0, "red1"), "red2"],
    ["the blue drop", [...put(0, "red1"), ...put(1, "red2")], "blue"],
  ] as const)("names %s as the first missing drop of hard", (_, events, drop) => {
    const state = play(initialState(hardWrong), events);
    expect(actionOf(state, spread)).toEqual({ type: "missing", drop });
  });

  // Rule: "After "Spread", the board shows one turn each 300 ms, from turn 1 to the last turn."
  // Rule: "## Example", step 4.
  it("shows one turn for each next event, and then checks the marks", () => {
    let state = spreading();
    expect(phaseOf(state)).toBe("spreading");
    expect(turnOf(state)).toBe(0);
    expect(textOf(coloursOf(state))).toBe(".r......b................");
    for (const turn of [1, 2, 3]) {
      state = transition(state, next);
      expect(turnOf(state)).toBe(turn);
      expect(phaseOf(state)).toBe("spreading");
      expect(resultsOf(state)).toEqual(noColours(25));
      expect(scoreOf(state)).toBe(0);
    }
    state = transition(state, next);
    expect(turnOf(state)).toBe(4);
    expect(phaseOf(state)).toBe("wrong");
    expect(scoreOf(state)).toBe(1);
    expect(textOf(coloursOf(state))).toBe("rrrb.rrbbbrrpbbrpb.brpbb.");
    const results = resultsOf(state);
    expect([results[2], results[7], results[15]]).toEqual([true, true, false]);
    expect(state.moves.at(-1)).toEqual({
      type: "spread",
      placement: { red1: 1, blue: 8 },
      turn: 4,
      matches: 2,
      isRight: false,
    });
    expect(transition(state, next)).toBe(state);
  });

  // Rule: "During the spread, the game ignores each drop key, "Undo" and "Spread"."
  // Rule: "After the solve, the game ignores each drop key, "Undo" and "Spread"."
  it.each([
    ["during the spread", spreading],
    ["after the solve", solved],
  ])("ignores the drop keys, undo and spread %s", (_, make) => {
    const before = play(make(), [select(0)]);
    for (const event of [key("red1"), key("blue"), undo, spread]) {
      expect(actionOf(before, event)).toBe("ignored");
      expect(transition(before, event)).toBe(before);
    }
  });

  it("ignores a next event when no spread runs", () => {
    const before = placed();
    expect(transition(before, next)).toBe(before);
  });

  // Rule: ""Spread" with the same placement as the last wrong spread does nothing and does not count."
  it.each([
    ["at once", []],
    ["after an undo and the same put", [undo, ...put(8, "blue")]],
    ["after a move and a move back", [...put(13, "blue"), ...put(8, "blue")]],
  ])("refuses the placement of the last wrong spread %s", (_, events) => {
    const before = play(wrongSpread(), events);
    expect(actionOf(before, spread)).toEqual({ type: "same" });
    expect(transition(before, spread)).toBe(before);
    expect(scoreOf(before)).toBe(1);
  });

  // Rule: "... the same placement as the last wrong spread" (not an earlier wrong spread).
  it("accepts the placement of an earlier wrong spread", () => {
    const state = play(wrongSpread(), [...put(9, "blue"), ...fullSpread, ...put(8, "blue")]);
    expect(actionOf(state, spread)).toBe("change");
    expect(scoreOf(play(state, fullSpread))).toBe(3);
  });

  // Rule: "A swap of two red drops that are both not late gives the same placement."
  it.each([
    ["blue", { type: "same" }],
    ["red1", "change"],
    ["red2", "change"],
  ] as const)("handles a swap of the red drops when %s is late", (late, action) => {
    const state = play(initialState({ ...hardWrong, late }), [
      ...put(0, "red1"),
      ...put(1, "red2"),
      ...put(2, "blue"),
      ...fullSpread,
      select(0),
      key("red1"),
      select(1),
      key("red2"),
      ...put(0, "red2"),
      ...put(1, "red1"),
    ]);
    expect(placementOf(state)).toEqual({ red1: 1, red2: 0, blue: 2 });
    expect(actionOf(state, spread)).toEqual(action);
  });

  // Rule: "When no turn changes a hexagon, the last turn is turn 0."
  // Rule: "A spread that changes no hexagon is a wrong spread and counts."
  it("stops at once at turn 0 when no hexagon can change", () => {
    const state = play(initialState(closed), [...put(0, "red1"), ...put(1, "blue"), spread]);
    expect(phaseOf(state)).toBe("wrong");
    expect(turnOf(state)).toBe(0);
    expect(scoreOf(state)).toBe(1);
    expect(textOf(coloursOf(state))).toBe("rb.......");
    expect(resultsOf(state).slice(5, 8)).toEqual([false, false, false]);
    expect(state.moves.at(-1)).toEqual({
      type: "spread",
      placement: { red1: 0, blue: 1 },
      turn: 0,
      matches: 0,
      isRight: false,
    });
    expect(transition(state, next)).toBe(state);
  });

  // Rule: "Hard: the spread does not stop at turn 1, because the late drop starts at turn 2."
  it("continues after a turn 1 that changes no hexagon", () => {
    const first = play(initialState(hardLate), [
      ...put(0, "red1"),
      ...put(1, "blue"),
      ...put(8, "red2"),
      spread,
      next,
    ]);
    expect(phaseOf(first)).toBe("spreading");
    expect(turnOf(first)).toBe(1);
    expect(textOf(coloursOf(first))).toBe("rb......r");
    const last = play(first, [next, next]);
    expect(turnOf(last)).toBe(3);
    expect(textOf(coloursOf(last))).toBe("rb...rrrr");
    expect(isSolved(last)).toBe(true);
  });
});

describe("diffuse machine example and score", () => {
  // Rule: "## Example", steps 1 to 7.
  it("plays the example", () => {
    let state = play(start(), put(1, "red1"));
    expect(state.moves.at(-1)).toEqual({ type: "drop", drop: "red1", from: null, to: 1 });

    state = transition(state, select(18));
    expect(actionOf(state, key("blue"))).toEqual({ type: "wall" });
    expect(transition(state, key("blue"))).toBe(state);

    state = play(state, put(8, "blue"));
    expect(state.moves.at(-1)).toEqual({ type: "drop", drop: "blue", from: null, to: 8 });

    state = play(state, fullSpread);
    expect(turnOf(state)).toBe(4);
    expect(scoreOf(state)).toBe(1);

    expect(actionOf(state, spread)).toEqual({ type: "same" });
    expect(transition(state, spread)).toBe(state);

    state = play(state, put(13, "blue"));
    expect(turnOf(state)).toBe(0);
    expect(scoreOf(state)).toBe(1);
    expect(coloursOf(state)).toEqual(noColours(25));

    state = play(state, [spread, next]);
    expect(textOf(coloursOf(state))).toBe("rrr..rrbb...bbb..b.......");
    state = play(state, [next, next, next]);
    expect(turnOf(state)).toBe(4);
    expect(textOf(coloursOf(state))).toBe("rrrp.rrbbbrpbbbpbb.bbbbb.");
    expect(isSolved(state)).toBe(true);
    expect(phaseOf(state)).toBe("solved");
    expect(scoreOf(state)).toBe(1);
    const results = resultsOf(state);
    expect([results[2], results[7], results[15]]).toEqual([true, true, true]);
    expect(state.moves.at(-1)).toEqual({
      type: "spread",
      placement: { red1: 1, blue: 13 },
      turn: 4,
      matches: 3,
      isRight: true,
    });
  });

  // Rule: "Score: each wrong spread. 0 is a perfect solve."
  it("gives 0 for a solve with no wrong spread", () => {
    const state = play(start(), [...put(1, "red1"), ...put(13, "blue"), ...fullSpread]);
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(0);
  });

  // Rule: "A change of a drop does not count. Only a wrong spread counts."
  it("does not count changes, undo or refused events", () => {
    const state = play(start(), [
      key("red1"),
      spread,
      undo,
      ...put(1, "red1"),
      key("red1"),
      undo,
      select(4),
      key("blue"),
      select(2),
      key("blue"),
      ...put(8, "blue"),
    ]);
    expect(scoreOf(state)).toBe(0);
  });
});

// This helper applies the inputs one after the other to a play.
function input(current: Play, inputs: readonly DiffuseInput[]): Play {
  return inputs.reduce((latest, one) => applyInput(latest, one), current);
}

describe("diffuse machine applyInput", () => {
  const slow: DiffuseInput = { type: "spread", instant: false };
  const instant: DiffuseInput = { type: "spread", instant: true };
  const drops: DiffuseInput[] = [
    { type: "select", index: 1 },
    { type: "drop", drop: "red1" },
    { type: "select", index: 8 },
    { type: "drop", drop: "blue" },
  ];
  const ready = (): Play => input(startPlay(easy), drops);

  // Contract: "An input whose action is a notice keeps that notice in "notice". The game does not change."
  // Contract: "When "notice" is already equal to that notice, it gives the same object back."
  it("keeps the notice of a refused input", () => {
    const before = startPlay(easy);
    const refused = applyInput(before, { type: "drop", drop: "red1" });
    expect(refused.notice).toEqual({ type: "no-hexagon" });
    expect(refused.game).toBe(before.game);
    expect(applyInput(refused, { type: "drop", drop: "red1" })).toBe(refused);
  });

  // Rule: "A select of a hexagon ... changes no drop, no colour, no score and no status text."
  it("keeps the notice after a select", () => {
    const state = input(startPlay(easy), [{ type: "undo" }, { type: "select", index: 3 }]);
    expect(state.notice).toEqual({ type: "no-change" });
    expect(state.game.selected).toBe(3);
  });

  it("removes the notice after a move", () => {
    const state = input(startPlay(easy), [{ type: "undo" }, ...drops]);
    expect(state.notice).toBeNull();
  });

  // Rule: "During the spread, the status does not change. It tells the result when the spread stops."
  it("keeps the notice until the spread stops", () => {
    const noticed: Play = { ...ready(), notice: { type: "wall" } };
    const running = input(noticed, [slow, { type: "next" }, { type: "select", index: 0 }]);
    expect(running.notice).toEqual({ type: "wall" });
    const stopped = input(running, [{ type: "next" }, { type: "next" }, { type: "next" }]);
    expect(phaseOf(stopped.game)).toBe("wrong");
    expect(stopped.notice).toBeNull();
  });

  // Rule: "When "reduce motion" is on, the board shows the last turn at once."
  it("shows the last turn at once with an instant spread", () => {
    const state = applyInput(ready(), instant);
    expect(turnOf(state.game)).toBe(4);
    expect(state.game).toEqual(wrongSpread());
    expect(state.notice).toBeNull();
  });

  it("starts at turn 0 with a spread that is not instant", () => {
    expect(turnOf(applyInput(ready(), slow).game)).toBe(0);
  });

  it("gives the notice of an instant spread that does not start", () => {
    const state = applyInput(startPlay(easy), instant);
    expect(state.notice).toEqual({ type: "missing", drop: "red1" });
  });

  // Contract: "An input with the action "ignored" gives the same object back."
  it("gives the same object for an ignored input", () => {
    const running = applyInput(ready(), slow);
    expect(applyInput(running, { type: "undo" })).toBe(running);
  });
});
