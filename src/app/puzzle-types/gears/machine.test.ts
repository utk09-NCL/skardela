// oxlint-disable max-lines, max-lines-per-function -- a rule test file has one describe block for each group of rules
import { describe, expect, it } from "vitest";
import { deepFreeze } from "../../../test/deep-freeze";
import example from "./examples/gears-0000.json";
import {
  actionOf,
  applyInput,
  correctCountOf,
  initialState,
  isSolved,
  marksOf,
  phaseOf,
  placementOf,
  resultsOf,
  scoreOf,
  startPlay,
  transition,
  type GameEvent,
  type GameState,
  type GearsInput,
  type Play,
} from "./machine";
import type { GearsPuzzle, Teeth } from "./puzzle";
import type { Item } from "./rules-check";

// The example of "rules.md".
const easy = example as GearsPuzzle;

// A gear on peg A touches the handle gear and marked gear 1, thus the gears lock. A gear on peg B touches no gear.
// Then marked gear 1 turns 8 ÷ 12 of a turn anticlockwise, from 8 o'clock to 12 o'clock.
const lockable: GearsPuzzle = {
  ...easy,
  handle: { x: 20, y: 40, teeth: 8 },
  marked: [{ x: 40, y: 25, teeth: 12, mark: 8 }],
  pegs: [
    { x: 40, y: 55 },
    { x: 70, y: 70 },
  ],
  tray: [12],
};

const handle: Item = { type: "handle" };
const marked = (index: number): Item => ({ type: "marked", index });
const peg = (index: number): Item => ({ type: "peg", index });

const select = (item: Item): GameEvent => ({ type: "select", item });
const gear = (teeth: Teeth): GameEvent => ({ type: "gear", teeth });
const undo: GameEvent = { type: "undo" };
const turn: GameEvent = { type: "turn" };
const stop: GameEvent = { type: "stop" };

// This function selects a peg and then a gear key.
const put = (index: number, teeth: Teeth): GameEvent[] => [select(peg(index)), gear(teeth)];

// This helper applies the events one after the other, as "useReducer" does.
function play(state: GameState, events: readonly GameEvent[]): GameState {
  return events.reduce((current, event) => transition(current, event), state);
}

const PEG_A = 0;
const PEG_B = 1;
const PEG_C = 2;
const PEG_D = 3;
const PEG_E = 4;

// The states of the example. In "wrongTurn", step 5 of the example is complete.
const start = initialState(easy);
const beforeTurn = play(start, [...put(PEG_C, 8), ...put(PEG_E, 12)]);
const turning = transition(beforeTurn, turn);
const wrongTurn = transition(turning, stop);
const solved = play(wrongTurn, [gear(12), ...put(PEG_D, 12), turn, stop]);

describe("gears machine start", () => {
  // Rule: "At the start, no item is selected, and all gears of the tray are in the tray."
  it("starts with no selection, no gear on a peg and no wrong turn", () => {
    expect(start.selected).toBeNull();
    expect(placementOf(start)).toEqual([null, null, null, null, null, null]);
    expect(start.changes).toEqual([]);
    expect(start.moves).toEqual([]);
    expect(start.turn).toBeNull();
    expect(phaseOf(start)).toBe("placing");
    expect(isSolved(start)).toBe(false);
    expect(scoreOf(start)).toBe(0);
  });

  // Rule: "At the start, the board shows "Correct marks: 0 of 2. Wrong turns: 0.""
  it("shows the start marks with no sign", () => {
    expect(marksOf(start)).toEqual([8, 6]);
    expect(resultsOf(start)).toEqual([null, null]);
    expect(correctCountOf(start)).toBe(0);
  });
});

describe("gears machine select", () => {
  // Rule: "A select of an item always works, also during the turn and after the solve. It changes no gear, no mark,
  // no score and no status text."
  it.each([
    ["at the start", start],
    ["during the turn", turning],
    ["after a wrong turn", wrongTurn],
    ["after the solve", solved],
  ])("changes only the selection %s", (_name, state) => {
    const after = transition(state, select(marked(0)));
    expect(after.selected).toEqual(marked(0));
    expect({ ...after, selected: state.selected }).toEqual(state);
  });

  // Rule: "Only one item is selected at a time."
  it("moves the selection to the new item", () => {
    const state = play(start, [select(handle), select(peg(PEG_B))]);
    expect(state.selected).toEqual(peg(PEG_B));
  });

  // Rule: "A second select of the selected item does nothing. The item stays selected."
  it.each([handle, marked(1), peg(PEG_A)])("ignores a second select of %o", (item) => {
    const state = transition(start, select(item));
    expect(actionOf(state, select(item))).toBe("ignored");
    expect(transition(state, select(item))).toBe(state);
  });

  it.each([marked(2), peg(6), peg(-1)])(
    "ignores a select of %o, which is not on the board",
    (item) => {
      expect(transition(start, select(item))).toBe(start);
    },
  );
});

describe("gears machine gear keys", () => {
  // Rule: "Select a peg, then the key of a gear. A gear of that size goes from the tray on the peg."
  it("puts a gear on the selected peg and keeps the peg selected", () => {
    const state = play(start, put(PEG_C, 8));
    expect(placementOf(state)).toEqual([null, null, 8, null, null, null]);
    expect(state.changes).toEqual([{ peg: PEG_C, from: null, to: 8 }]);
    expect(state.moves).toEqual([{ type: "gear", peg: PEG_C, from: null, to: 8 }]);
    // Rule: "After a gear key, "Undo" and "Turn handle", the item stays selected."
    expect(state.selected).toEqual(peg(PEG_C));
    expect(scoreOf(state)).toBe(0);
  });

  // Rule: "The key of the same size as the gear on the selected peg takes that gear off the board."
  it("takes the gear off with the key of the same size", () => {
    const state = play(start, [...put(PEG_C, 8), gear(8)]);
    expect(placementOf(state)).toEqual([null, null, null, null, null, null]);
    expect(state.moves.at(-1)).toEqual({ type: "gear", peg: PEG_C, from: 8, to: null });
    expect(scoreOf(state)).toBe(0);
  });

  // Rule: "The key of a different size on a peg with a gear replaces the gear. The first gear goes back to the tray.
  // This is one change."
  it("replaces a gear as one change", () => {
    const state = play(start, [...put(PEG_E, 8), gear(12)]);
    expect(placementOf(state)).toEqual([null, null, null, null, 12, null]);
    expect(state.changes).toHaveLength(2);
    expect(state.changes.at(-1)).toEqual({ peg: PEG_E, from: 8, to: 12 });
    // The 8-tooth gear is in the tray again, thus it can go on peg B.
    expect(actionOf(transition(state, select(peg(PEG_B))), gear(8))).toBe("change");
    // Rule: "A change of a gear does not count. Only a wrong turn counts."
    expect(scoreOf(state)).toBe(0);
  });

  // Rule: "A gear key with no selected peg does nothing." This is also true when the handle gear or a marked gear is
  // selected.
  it.each([
    ["no item", start],
    ["the handle gear", transition(start, select(handle))],
    ["a marked gear", transition(start, select(marked(0)))],
  ])("asks for a peg with %s selected", (_name, state) => {
    expect(actionOf(state, gear(8))).toEqual({ type: "no-peg" });
    expect(transition(state, gear(8))).toBe(state);
  });

  // Rule: "A gear key with no gear of that size in the tray does nothing."
  it("does nothing with no gear of the size in the tray", () => {
    const state = play(start, [...put(PEG_D, 12), select(peg(PEG_B))]);
    expect(actionOf(state, gear(12))).toEqual({ type: "not-in-tray", teeth: 12 });
    expect(transition(state, gear(12))).toBe(state);
  });

  // Rule: "When there is no gear of that size in the tray and the gear also does not fit, the status tells that there
  // is no gear in the tray."
  it("tells first that the gear is not in the tray", () => {
    const state = play(start, [...put(PEG_D, 12), select(peg(PEG_A))]);
    expect(actionOf(state, gear(12))).toEqual({ type: "not-in-tray", teeth: 12 });
  });

  // Rule: "A gear key for a gear that does not fit does nothing." When it overlaps two or more gears, the status
  // names the first one.
  it.each([
    ["peg A", PEG_A],
    ["peg C, where it overlaps two gears", PEG_C],
  ])("does not put a gear that does not fit on %s", (_name, index) => {
    const state = transition(start, select(peg(index)));
    expect(actionOf(state, gear(12))).toEqual({
      type: "overlap",
      teeth: 12,
      peg: index,
      item: marked(0),
    });
    expect(transition(state, gear(12))).toBe(state);
  });

  // Rule: "A gear that overlaps a different gear does not fit". Peg B and peg D are less than 25 units apart.
  it("does not put a gear that overlaps a gear on a peg", () => {
    const state = play(start, [...put(PEG_B, 8), select(peg(PEG_D))]);
    expect(actionOf(state, gear(12))).toEqual({
      type: "overlap",
      teeth: 12,
      peg: PEG_D,
      item: peg(PEG_B),
    });
  });

  it("ignores a size that the tray does not have at the start", () => {
    const state = transition(start, select(peg(PEG_B)));
    expect(actionOf(state, gear(16))).toBe("ignored");
    expect(transition(state, gear(16))).toBe(state);
  });
});

describe("gears machine turn", () => {
  // Rule: "Select "Turn handle" when all gears of the tray are on the board."
  it.each([
    ["no gear", start, 2],
    ["one gear", play(start, put(PEG_C, 8)), 1],
  ])("does nothing with %s on the board", (_name, state, count) => {
    expect(actionOf(state, turn)).toEqual({ type: "tray-not-empty", count });
    expect(transition(state, turn)).toBe(state);
  });

  it("starts the turn with no result", () => {
    expect(phaseOf(turning)).toBe("turning");
    expect(turning.turn?.hasStopped).toBe(false);
    expect(turning.turn?.result).toEqual({
      isLocked: false,
      handle: 1,
      marked: [1, 1],
      pegs: [0, 0, -1, 0, -1, 0],
    });
    expect(turning.selected).toEqual(peg(PEG_E));
    // Rule: "The correct marks and the wrong turns do not change until the turn stops."
    expect(marksOf(turning)).toEqual([8, 6]);
    expect(resultsOf(turning)).toEqual([null, null]);
    expect(correctCountOf(turning)).toBe(0);
    expect(scoreOf(turning)).toBe(0);
    expect(turning.moves).toEqual(beforeTurn.moves);
  });

  // Rule: "During the turn, the game ignores each gear key, "Undo" and "Turn handle"."
  it.each([gear(12), gear(8), undo, turn])("ignores %o during the turn", (event) => {
    expect(actionOf(turning, event)).toBe("ignored");
    expect(transition(turning, event)).toBe(turning);
  });

  it.each([
    ["before a turn", beforeTurn],
    ["after a wrong turn", wrongTurn],
  ])("ignores a stop %s", (_name, state) => {
    expect(transition(state, stop)).toBe(state);
  });

  // Rule: "After a wrong turn, the marks stay where they are, with ✓ and ✗."
  it("shows the marks and the signs after a wrong turn", () => {
    expect(phaseOf(wrongTurn)).toBe("wrong");
    expect(wrongTurn.turn?.hasStopped).toBe(true);
    expect(marksOf(wrongTurn)).toEqual([4, 12]);
    expect(resultsOf(wrongTurn)).toEqual([false, true]);
    expect(correctCountOf(wrongTurn)).toBe(1);
    expect(scoreOf(wrongTurn)).toBe(1);
    expect(wrongTurn.selected).toEqual(peg(PEG_E));
    expect(wrongTurn.moves.at(-1)).toEqual({
      type: "turn",
      placement: [null, null, 8, null, 12, null],
      isLocked: false,
      correct: 1,
      isRight: false,
    });
  });

  // Rule: ""Turn handle" with the same placement as the last wrong turn does nothing and does not count."
  it.each([
    ["at once", wrongTurn],
    ["after an undo and the same gear again", play(wrongTurn, [undo, gear(12)])],
    ["after a take off and a put of the same gear", play(wrongTurn, [gear(12), gear(12)])],
  ])("refuses the same placement %s", (_name, state) => {
    expect(actionOf(state, turn)).toEqual({ type: "same" });
    expect(transition(state, turn)).toBe(state);
  });

  // The rule compares with the last wrong turn only.
  it("accepts an earlier placement after a different wrong turn", () => {
    const second = play(wrongTurn, [...put(PEG_C, 8), ...put(PEG_B, 8), turn, stop]);
    expect(scoreOf(second)).toBe(2);
    const state = play(second, [gear(8), ...put(PEG_C, 8)]);
    expect(actionOf(state, turn)).toBe("change");
    expect(scoreOf(play(state, [turn, stop]))).toBe(3);
  });

  // Rule: "The next change of a gear, or "Undo", puts all marks back to their start and clears the ✓ and ✗."
  // After a turn, all gears are on the board. Thus the next change of a gear is a take off.
  it.each([
    ["a take off", gear(12)],
    ["an undo", undo],
  ])("puts the marks back to their start after %s", (_name, event) => {
    const state = transition(wrongTurn, event);
    expect(state.turn).toBeNull();
    expect(phaseOf(state)).toBe("placing");
    expect(marksOf(state)).toEqual([8, 6]);
    expect(resultsOf(state)).toEqual([null, null]);
    expect(correctCountOf(state)).toBe(0);
    expect(scoreOf(state)).toBe(1);
  });
});

describe("gears machine locked gears", () => {
  const locked = play(initialState(lockable), [...put(PEG_A, 12), turn]);

  // Rules: "When the gears are locked, the board shows the result at once." and "A turn with locked gears is a wrong
  // turn and counts."
  it("stops at once and counts a wrong turn", () => {
    expect(locked.turn?.hasStopped).toBe(true);
    expect(locked.turn?.result.isLocked).toBe(true);
    expect(phaseOf(locked)).toBe("wrong");
    expect(scoreOf(locked)).toBe(1);
    expect(marksOf(locked)).toEqual([8]);
    expect(resultsOf(locked)).toEqual([false]);
    expect(correctCountOf(locked)).toBe(0);
    expect(locked.moves.at(-1)).toEqual({
      type: "turn",
      placement: [12, null],
      isLocked: true,
      correct: 0,
      isRight: false,
    });
  });

  it("refuses a second turn of the same locked placement", () => {
    expect(actionOf(locked, turn)).toEqual({ type: "same" });
  });

  it("can be solved after the locked turn", () => {
    const state = play(locked, [gear(12), ...put(PEG_B, 12), turn, stop]);
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(1);
  });
});

describe("gears machine undo", () => {
  // Rule: ""Undo" takes back the last change of a gear: a put, a replacement or a take off, one at a time."
  it.each([
    ["a put", put(PEG_E, 8), null, 8],
    ["a replacement", [...put(PEG_E, 8), gear(12)], 8, 12],
    ["a take off", [...put(PEG_E, 8), gear(8)], 8, null],
  ] as const)("takes back %s", (_name, events, before, after) => {
    const changed = play(start, events);
    const state = transition(changed, undo);
    expect(placementOf(state)[PEG_E]).toBe(before);
    expect(state.changes).toEqual(changed.changes.slice(0, -1));
    expect(state.moves.at(-1)).toEqual({ type: "undo", peg: PEG_E, from: after, to: before });
    expect(state.selected).toEqual(peg(PEG_E));
    expect(scoreOf(state)).toBe(0);
  });

  it("takes back the changes one at a time", () => {
    const state = play(start, [...put(PEG_C, 8), ...put(PEG_E, 12), undo]);
    expect(placementOf(state)).toEqual([null, null, 8, null, null, null]);
    expect(placementOf(transition(state, undo))).toEqual([null, null, null, null, null, null]);
  });

  // Rule: ""Undo" with no change of a gear does nothing."
  it.each([
    ["at the start", start],
    ["after each change is taken back", play(start, [...put(PEG_C, 8), undo])],
  ])("does nothing %s", (_name, state) => {
    expect(actionOf(state, undo)).toEqual({ type: "no-change" });
    expect(transition(state, undo)).toBe(state);
  });

  // Rule: "After a wrong turn, one "Undo" puts the marks back to their start and takes back the last change."
  it("takes back the last change with one undo after a wrong turn", () => {
    const state = transition(wrongTurn, undo);
    expect(placementOf(state)).toEqual([null, null, 8, null, null, null]);
    expect(marksOf(state)).toEqual([8, 6]);
    expect(scoreOf(state)).toBe(1);
  });
});

describe("gears machine example", () => {
  // Rule: "## Example", steps 1 to 4.
  it("plays the steps before the first turn", () => {
    const atA = transition(start, select(peg(PEG_A)));
    expect(actionOf(atA, gear(12))).toEqual({
      type: "overlap",
      teeth: 12,
      peg: PEG_A,
      item: marked(0),
    });
    const step2 = play(atA, put(PEG_C, 8));
    expect(placementOf(step2)).toEqual([null, null, 8, null, null, null]);
    expect(actionOf(step2, turn)).toEqual({ type: "tray-not-empty", count: 1 });
    expect(placementOf(beforeTurn)).toEqual([null, null, 8, null, 12, null]);
  });

  // Rule: "## Example", steps 6 to 9. Step 5 is in the state "wrongTurn".
  it("plays the steps after the wrong turn", () => {
    expect(actionOf(wrongTurn, turn)).toEqual({ type: "same" });
    const step7 = transition(wrongTurn, gear(12));
    expect(step7.moves.at(-1)).toEqual({ type: "gear", peg: PEG_E, from: 12, to: null });
    expect(marksOf(step7)).toEqual([8, 6]);
    expect(resultsOf(step7)).toEqual([null, null]);
    const step8 = play(step7, put(PEG_D, 12));
    expect(placementOf(step8)).toEqual([null, null, 8, 12, null, null]);
    const step9 = transition(step8, turn);
    expect(step9.turn?.result).toEqual({
      isLocked: false,
      handle: 1,
      marked: [-1, -1],
      pegs: [0, 0, 1, -1, 0, 0],
    });
    expect(isSolved(step9)).toBe(false);
    expect(isSolved(transition(step9, stop))).toBe(true);
  });

  // Rule: "The status says for example "The gears turned. All 2 marks are correct. You solved the puzzle with 1 wrong
  // turn.""
  it("solves the puzzle with 1 wrong turn", () => {
    expect(isSolved(solved)).toBe(true);
    expect(phaseOf(solved)).toBe("solved");
    expect(scoreOf(solved)).toBe(1);
    expect(marksOf(solved)).toEqual([12, 12]);
    expect(resultsOf(solved)).toEqual([true, true]);
    expect(correctCountOf(solved)).toBe(2);
    expect(solved.moves.at(-1)).toEqual({
      type: "turn",
      placement: [null, null, 8, 12, null, null],
      isLocked: false,
      correct: 2,
      isRight: true,
    });
  });

  // Rule: "0 is a perfect solve."
  it("scores 0 for a correct first turn", () => {
    const state = play(start, [...put(PEG_C, 8), ...put(PEG_D, 12), turn, stop]);
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(0);
  });

  // Rule: "After the solve, the game ignores each gear key, "Undo" and "Turn handle"."
  it.each([gear(12), gear(8), undo, turn, stop])("ignores %o after the solve", (event) => {
    expect(actionOf(solved, event)).toBe("ignored");
    expect(transition(solved, event)).toBe(solved);
  });
});

describe("gears machine restart and purity", () => {
  // Rule: "Restart puts all gears back in the tray [...] "Undo" cannot take back a change from before Restart."
  it("has nothing to undo in a new game", () => {
    const again = initialState(easy);
    expect(placementOf(again)).toEqual([null, null, null, null, null, null]);
    expect(scoreOf(again)).toBe(0);
    expect(actionOf(again, undo)).toEqual({ type: "no-change" });
  });

  it("never changes a state in place", () => {
    const events = [...put(PEG_C, 8), ...put(PEG_E, 12), turn, stop, undo];
    const all = [...events, ...put(PEG_D, 12), turn, stop];
    let state = deepFreeze(initialState(easy));
    for (const event of all) {
      state = deepFreeze(transition(state, event));
    }
    expect(isSolved(state)).toBe(true);
  });
});

// This helper applies the inputs of the UI one after the other.
function act(current: Play, inputs: readonly GearsInput[]): Play {
  return inputs.reduce((value, input) => applyInput(value, input), current);
}

const animated: GearsInput = { type: "turn", instant: false };
const instant: GearsInput = { type: "turn", instant: true };

describe("gears play", () => {
  const ready = act(startPlay(easy), [...put(PEG_C, 8), ...put(PEG_E, 12)] as GearsInput[]);

  it("starts with the start state and no notice", () => {
    expect(startPlay(easy)).toEqual({ game: initialState(easy), notice: null });
  });

  // Rule: "After "Turn handle", the handle gear turns one full turn in 2 seconds."
  it("does not stop an animated turn", () => {
    expect(phaseOf(applyInput(ready, animated).game)).toBe("turning");
  });

  // Rule: "When "reduce motion" is on, the board shows the result at once."
  it("stops an instant turn in the same input", () => {
    const state = applyInput(ready, instant);
    expect(state.game).toEqual(wrongTurn);
    expect(state.notice).toBeNull();
  });

  // Rule: "When the gears are locked, the board shows the result at once."
  it("stops a locked turn at once, also with motion", () => {
    const state = act(startPlay(lockable), [select(peg(PEG_A)) as GearsInput]);
    const after = act(state, [{ type: "gear", teeth: 12 }, animated]);
    expect(phaseOf(after.game)).toBe("wrong");
    expect(scoreOf(after.game)).toBe(1);
  });

  it("keeps a notice and does not change the game", () => {
    const state = applyInput(ready, { type: "gear", teeth: 16 });
    expect(state).toBe(ready);
    const noChange = applyInput(startPlay(easy), { type: "undo" });
    expect(noChange.notice).toEqual({ type: "no-change" });
    expect(noChange.game).toEqual(initialState(easy));
    expect(applyInput(noChange, { type: "undo" })).toBe(noChange);
  });

  it("gives the notice of a turn with gears in the tray", () => {
    const state = applyInput(startPlay(easy), instant);
    expect(state.notice).toEqual({ type: "tray-not-empty", count: 2 });
  });

  // Rule: "A select of an item [...] changes [...] no status text."
  it("keeps the notice after a select", () => {
    const noChange = applyInput(startPlay(easy), { type: "undo" });
    const state = applyInput(noChange, { type: "select", item: handle });
    expect(state.game.selected).toEqual(handle);
    expect(state.notice).toEqual({ type: "no-change" });
  });

  // Rule: "During the turn, the status does not change. It tells the result when the turn stops."
  it("keeps the notice at the start of a turn and clears it at the stop", () => {
    const noted: Play = { ...ready, notice: { type: "no-peg" } };
    const spinning = applyInput(noted, animated);
    expect(spinning.notice).toEqual({ type: "no-peg" });
    expect(applyInput(spinning, { type: "stop" }).notice).toBeNull();
  });

  it("clears the notice after a change of a gear", () => {
    const noted: Play = { ...ready, notice: { type: "no-peg" } };
    expect(applyInput(noted, { type: "gear", teeth: 12 }).notice).toBeNull();
  });

  it("gives the same object back for an ignored input", () => {
    const state = applyInput(startPlay(easy), { type: "stop" });
    expect(applyInput(state, { type: "stop" })).toBe(state);
  });
});
