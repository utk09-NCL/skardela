// oxlint-disable max-lines, max-lines-per-function -- a rule test file has one describe block for each group of rules
import { describe, expect, it } from "vitest";
import example from "./examples/cascade-0000.json";
import {
  actionOf,
  applyInput,
  binsOf,
  currentBall,
  initialState,
  isSolved,
  pathLine,
  phaseOf,
  scoreOf,
  sidesOf,
  startPlay,
  transition,
  type CascadeInput,
  type GameEvent,
  type GameState,
  type Play,
} from "./machine";
import type { CascadePuzzle } from "./puzzle";
import { readBoard, type Side } from "./rules-check";

// The example is the rules.md example: easy, ".", ">.", "..." and bins ".1.2".
const easy = example as CascadePuzzle;

// A board with one row and one ball. The ball must land in bin 1 (the left bin).
const tiny: CascadePuzzle = { ...easy, switches: ["."], bins: "1." };

// A board where the switch of row 1 is locked to the left, and ball 1 must land in bin 2 of 3.
// Only the first switch is locked, thus the others can turn.
const lockedLeft: CascadePuzzle = { ...easy, switches: ["<", "..", "..."], bins: ".12." };

const L: Side = "left";
const R: Side = "right";

const turn = (index: number): GameEvent => ({ type: "turn", index });
const reset: GameEvent = { type: "reset" };
const drop: GameEvent = { type: "drop" };
const land: GameEvent = { type: "land" };

// This helper applies the events one after the other, as "useReducer" does.
function play(state: GameState, events: readonly GameEvent[]): GameState {
  return events.reduce((current, event) => transition(current, event), state);
}

// This helper drops one ball and lets it land.
const run: readonly GameEvent[] = [drop, land];

// The state after step 2 of the example: row 1, switch 1, row 2, switch 2 and row 3, switch 2 point left.
const set = play(initialState(easy), [turn(0), turn(2), turn(4)]);
// The state after step 3: ball 1 landed in bin 2, its bin.
const running = play(set, run);
// The state after step 5: ball 2 landed in bin 3. The run ended.
const wrong = play(running, run);
// The state after step 8: the puzzle is solved with 1 wrong run.
const solved = play(wrong, [turn(2), ...run, ...run]);

describe("cascade machine start", () => {
  // Rule: "At the start, each switch that is not locked points right. No ball is in a bin."
  it("starts with the setting of the start, no balls and no moves", () => {
    const state = initialState(easy);
    expect(state.board).toEqual(readBoard(easy.switches, easy.bins));
    expect(sidesOf(state)).toEqual([R, R, R, R, R, R]);
    expect(state.landed).toEqual([]);
    expect(state.falling).toBeNull();
    expect(state.moves).toEqual([]);
    expect(phaseOf(state)).toBe("setting");
    expect(isSolved(state)).toBe(false);
  });

  // Rule: "A locked switch ... points left or right, as the puzzle gives."
  it("starts a locked switch on its side", () => {
    const state = initialState(lockedLeft);
    expect(sidesOf(state)).toEqual([L, R, R, R, R, R]);
    expect(sidesOf(initialState(easy))[1]).toBe(R);
  });

  // Rule: "The board shows "Ball: 1 of 2. Wrong runs: 0.""
  it("starts at ball 1 with no wrong runs", () => {
    const state = initialState(easy);
    expect(currentBall(state)).toBe(0);
    expect(scoreOf(state)).toBe(0);
  });

  // Rule: "After a ball lands, a line shows its path." No ball landed yet.
  it("shows no path line at the start", () => {
    expect(pathLine(initialState(easy))).toBeNull();
  });

  // Rule: "That bin shows the ball ... Each other bin shows no text." No ball is in a bin at the start.
  it("shows the ball of each bin and no ball in a bin", () => {
    expect(binsOf(initialState(easy))).toEqual([
      { ball: null, hasBall: false },
      { ball: 0, hasBall: false },
      { ball: null, hasBall: false },
      { ball: 1, hasBall: false },
    ]);
  });
});

describe("cascade machine turn", () => {
  // Rule: "Before the first drop of a run, select a switch to turn it to the other side."
  it("turns a switch to the other side and logs a turn move", () => {
    const state = transition(initialState(easy), turn(0));
    expect(sidesOf(state)).toEqual([L, R, R, R, R, R]);
    expect(state.moves).toEqual([{ type: "turn", index: 0, side: L }]);
    expect(actionOf(initialState(easy), turn(0))).toBe("change");
  });

  // Rule: "Two turns of the same switch put it back to its first side."
  it("puts a switch back with two turns", () => {
    const state = play(initialState(easy), [turn(3), turn(3)]);
    expect(sidesOf(state)).toEqual([R, R, R, R, R, R]);
    expect(state.moves).toEqual([
      { type: "turn", index: 3, side: L },
      { type: "turn", index: 3, side: R },
    ]);
  });

  // Rule: "A turn of a switch does not count."
  it("does not count a turn", () => {
    const state = play(initialState(easy), [turn(0), turn(0), turn(2)]);
    expect(scoreOf(state)).toBe(0);
  });

  // Rule: "A select on a locked switch does nothing and does not count."
  it("does nothing for a locked switch", () => {
    const state = initialState(easy);
    expect(actionOf(state, turn(1))).toBe("locked");
    expect(transition(state, turn(1))).toBe(state);
    expect(scoreOf(state)).toBe(0);
  });

  // Rule: "A locked switch does not turn." Also a locked switch that points left.
  it("does nothing for a locked switch that points left", () => {
    const state = initialState(lockedLeft);
    expect(actionOf(state, turn(0))).toBe("locked");
    expect(transition(state, turn(0))).toBe(state);
  });

  // Rule: "A select on a locked switch does nothing and does not count. ... This is also true during a run."
  it("tells a locked switch also during a run", () => {
    expect(actionOf(running, turn(1))).toBe("locked");
    expect(transition(running, turn(1))).toBe(running);
  });

  // Rule: "During a run, a select on a switch that is not locked does nothing and does not count."
  it("tells that the switches are fixed during a run", () => {
    expect(actionOf(running, turn(5))).toBe("fixed");
    expect(transition(running, turn(5))).toBe(running);
    expect(scoreOf(running)).toBe(0);
  });

  it("ignores a select of an index that is not a switch", () => {
    const state = initialState(easy);
    expect(actionOf(state, turn(-1))).toBe("ignored");
    expect(transition(state, turn(-1))).toBe(state);
    expect(transition(state, turn(6))).toBe(state);
    expect(transition(state, turn(1.5))).toBe(state);
  });
});

describe("cascade machine reset", () => {
  // Rule: ""Reset switches" turns each switch that is not locked to the right."
  it("turns each switch that is not locked to the right", () => {
    const state = play(initialState(easy), [turn(0), turn(3), turn(5), reset]);
    expect(sidesOf(state)).toEqual([R, R, R, R, R, R]);
    expect(state.moves.at(-1)).toEqual({ type: "reset" });
    expect(scoreOf(state)).toBe(0);
  });

  // Rule: ""Reset switches" turns each switch that is not locked to the right." A locked switch stays.
  it("does not turn a locked switch that points left", () => {
    const state = play(initialState(lockedLeft), [turn(1), turn(4), reset]);
    expect(sidesOf(state)).toEqual([L, R, R, R, R, R]);
  });

  // Rule: "Before a run, "Reset switches" does nothing when each switch that is not locked already points right."
  it("does nothing when each switch that is not locked points right", () => {
    const state = initialState(easy);
    expect(actionOf(state, reset)).toBe("ignored");
    expect(transition(state, reset)).toBe(state);
  });

  it("does not count a locked left switch as a switch to turn", () => {
    const state = initialState(lockedLeft);
    expect(actionOf(state, reset)).toBe("ignored");
    expect(transition(state, reset)).toBe(state);
  });

  it("changes the game when a switch that is not locked points left", () => {
    const state = transition(initialState(easy), turn(2));
    expect(actionOf(state, reset)).toBe("change");
  });

  // Rule: "During a run, "Reset switches" does nothing and does not count. The status says the same text."
  it("tells that the switches are fixed during a run", () => {
    expect(actionOf(running, reset)).toBe("fixed");
    expect(transition(running, reset)).toBe(running);
    expect(scoreOf(running)).toBe(0);
  });

  // Rule: "It works only before the first drop of a run." A run that ended is over, thus it works again.
  it("works again after a wrong run", () => {
    expect(actionOf(wrong, reset)).toBe("change");
  });
});

describe("cascade machine drop and land", () => {
  // Rule: "Select "Drop ball" to drop the next ball." The example, step 3.
  it("starts a fall of the first ball with the sides of the setting", () => {
    const state = transition(set, drop);
    expect(phaseOf(state)).toBe("falling");
    expect(state.falling?.bin).toBe(1);
    expect(state.falling?.passes.map((pass) => pass.index)).toEqual([0, 1, 4]);
    expect(state.moves).toEqual(set.moves);
    expect(actionOf(set, drop)).toBe("change");
  });

  // Rule: "During the fall, the board shows the ball that falls ... The number changes when the ball lands."
  it("shows the ball that falls, then the next ball after the land", () => {
    const falling = transition(set, drop);
    expect(currentBall(falling)).toBe(0);
    expect(currentBall(transition(falling, land))).toBe(1);
  });

  // Rule: "When "reduce motion" is on, ... the switches show their new sides at once." During a fall, they show the old sides.
  it("shows the sides before the fall during a fall", () => {
    const falling = transition(set, drop);
    expect(sidesOf(falling)).toEqual([L, R, L, R, L, R]);
  });

  // Rule: "A ball that lands in its bin stays there."
  it("keeps a ball that lands in its bin", () => {
    expect(phaseOf(running)).toBe("running");
    expect(running.landed).toHaveLength(1);
    expect(running.landed[0]?.bin).toBe(1);
    expect(running.falling).toBeNull();
    expect(running.moves.at(-1)).toEqual({
      type: "drop",
      ball: 0,
      drop: running.landed[0],
      isRight: true,
    });
    expect(binsOf(running)[1]).toEqual({ ball: 0, hasBall: true });
    expect(binsOf(running)[3]).toEqual({ ball: 1, hasBall: false });
  });

  // Rule: "A switch that is not locked flips to the other side after each ball passes it." The example, step 3.
  it("flips the switches that the ball passed", () => {
    expect(sidesOf(running)).toEqual([R, R, L, R, R, R]);
  });

  // Rule: "The balls drop one at a time, in the order 1, 2, 3, 4."
  it("drops the next ball with the flipped switches", () => {
    const falling = transition(running, drop);
    expect(phaseOf(falling)).toBe("falling");
    expect(falling.falling?.passes.map((pass) => pass.index)).toEqual([0, 2, 4]);
    expect(actionOf(running, drop)).toBe("change");
  });

  // Rule: "A run ends only when a ball lands in a different bin, or with the solve."
  it("does not end a run when a ball lands in its bin", () => {
    expect(running.landed).toHaveLength(1);
    expect(phaseOf(running)).toBe("running");
    expect(scoreOf(running)).toBe(0);
  });

  // Rule: "A ball that lands in a different bin ends the run. This is a wrong run."
  // Rule: "After a wrong run, the balls leave the bins".
  it("ends the run when a ball lands in a different bin", () => {
    expect(phaseOf(wrong)).toBe("setting");
    expect(wrong.landed).toEqual([]);
    expect(wrong.falling).toBeNull();
    expect(currentBall(wrong)).toBe(0);
    const last = wrong.moves.at(-1);
    expect(last).toMatchObject({ type: "drop", ball: 1, isRight: false });
    expect(binsOf(wrong).every((bin) => !bin.hasBall)).toBe(true);
  });

  // Rule: "After a wrong run, ... each switch goes back to its side at the start of the run."
  it("puts each switch back to its side at the start of the run", () => {
    expect(sidesOf(wrong)).toEqual([L, R, L, R, L, R]);
    expect(wrong.setting).toEqual([L, R, L, R, L, R]);
  });

  // Rule: "The player can then change the switches and start a new run."
  it("lets the player turn a switch after a wrong run", () => {
    expect(actionOf(wrong, turn(5))).toBe("change");
    expect(sidesOf(transition(wrong, turn(5)))).toEqual([L, R, L, R, L, L]);
  });

  // Rule: "A wrong run counts one time, also when it ends at ball 1."
  it("ends a run at ball 1 and counts one wrong run", () => {
    // The start setting sends ball 1 of the tiny board to bin 2, but it must land in bin 1.
    const state = play(initialState(tiny), run);
    expect(phaseOf(state)).toBe("setting");
    expect(scoreOf(state)).toBe(1);
    expect(sidesOf(state)).toEqual([R]);
    expect(state.landed).toEqual([]);
  });

  // Rule: "The game checks each ball when it lands. The player does not select "Check"."
  it("checks the ball at the land and not at the drop", () => {
    const state = transition(initialState(tiny), drop);
    expect(scoreOf(state)).toBe(0);
    expect(state.moves).toEqual([]);
  });

  // Rule: "During the fall, the game ignores a select of a switch, "Drop ball" and "Reset switches"."
  it("ignores a turn, a drop and a reset during a fall", () => {
    const falling = transition(set, drop);
    for (const event of [turn(0), turn(1), turn(3), drop, reset]) {
      expect(actionOf(falling, event)).toBe("ignored");
      expect(transition(falling, event)).toBe(falling);
    }
  });

  // Rule: "Select "Drop ball"" ... a land needs a fall.
  it("ignores a land when no ball falls", () => {
    expect(actionOf(set, land)).toBe("ignored");
    expect(transition(set, land)).toBe(set);
    expect(transition(running, land)).toBe(running);
  });

  // Rule: "A run is the drops from one setting of the switches." A new run with the same setting is permitted.
  it("counts again when a new run with the same setting is wrong", () => {
    const again = play(wrong, run);
    expect(scoreOf(again)).toBe(1);
    expect(again.landed).toHaveLength(1);
    const twice = play(again, run);
    expect(scoreOf(twice)).toBe(2);
    expect(sidesOf(twice)).toEqual([L, R, L, R, L, R]);
  });
});

describe("cascade machine path line", () => {
  // Rule: "After a ball lands, a line shows its path."
  it("shows the path of the ball that landed", () => {
    expect(pathLine(running)).toBe(running.landed[0]);
    expect(pathLine(running)?.bin).toBe(1);
  });

  it("shows no line during a fall", () => {
    expect(pathLine(transition(set, drop))).toBeNull();
    expect(pathLine(transition(running, drop))).toBeNull();
  });

  // Rule: "The line stays until the next drop, the next turn of a switch or "Reset switches"."
  it("removes the line at the next turn", () => {
    expect(pathLine(transition(wrong, turn(5)))).toBeNull();
  });

  it("removes the line at a reset", () => {
    const turned = transition(wrong, turn(5));
    expect(pathLine(transition(turned, reset))).toBeNull();
    expect(pathLine(transition(wrong, reset))).toBeNull();
  });

  // Rule: the example, step 5: after a wrong ball, a line shows the path of the wrong ball.
  it("shows the path of the wrong ball after a wrong run", () => {
    expect(pathLine(wrong)?.bin).toBe(2);
    expect(pathLine(wrong)?.passes.map((pass) => pass.index)).toEqual([0, 2, 4]);
  });

  it("shows the path of the last ball after the solve", () => {
    expect(pathLine(solved)?.bin).toBe(3);
  });

  it("keeps the line after a select that does nothing", () => {
    expect(pathLine(transition(running, turn(5)))).toBe(running.landed[0]);
    expect(pathLine(transition(running, turn(1)))).toBe(running.landed[0]);
  });
});

describe("cascade machine solve", () => {
  // Rule: "When it is the last ball, the puzzle is solved."
  it("solves the puzzle when the last ball lands in its bin", () => {
    expect(phaseOf(solved)).toBe("solved");
    expect(isSolved(solved)).toBe(true);
    expect(solved.landed).toHaveLength(2);
  });

  it("does not solve the puzzle before the last ball", () => {
    expect(isSolved(running)).toBe(false);
    expect(isSolved(wrong)).toBe(false);
    expect(isSolved(transition(running, drop))).toBe(false);
  });

  // Rule: "After the solve, the board shows "Ball: 2 of 2." with the balls of the level."
  it("shows the last ball after the solve", () => {
    expect(currentBall(solved)).toBe(1);
  });

  // Rule: "Ball 1 landed in bin 2 ... You solved the puzzle" - each ball is in its bin.
  it("shows each ball in its bin after the solve", () => {
    expect(binsOf(solved)).toEqual([
      { ball: null, hasBall: false },
      { ball: 0, hasBall: true },
      { ball: null, hasBall: false },
      { ball: 1, hasBall: true },
    ]);
  });

  it("shows the sides after the last ball", () => {
    expect(sidesOf(solved)).toEqual([L, R, L, R, R, L]);
  });

  // Rule: "After the solve, the game ignores each select of a switch, "Drop ball" and "Reset switches"."
  it("ignores each event after the solve", () => {
    for (const event of [turn(0), turn(1), turn(5), turn(9), reset, drop, land]) {
      expect(actionOf(solved, event)).toBe("ignored");
      expect(transition(solved, event)).toBe(solved);
    }
  });

  // Rule: "When it is the last ball, the puzzle is solved." A board with one ball.
  it("solves a board with one ball at its first run", () => {
    const state = play(initialState(tiny), [turn(0), ...run]);
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(0);
    expect(currentBall(state)).toBe(0);
  });
});

describe("cascade machine example", () => {
  // Rule: the example in "## Example", step by step.
  it("plays the example with its wrong step", () => {
    // Step 1: the locked switch does nothing.
    let state = initialState(easy);
    expect(transition(state, turn(1))).toBe(state);

    // Step 2: turn three switches to the left.
    state = play(state, [turn(0), turn(2), turn(4)]);
    expect(sidesOf(state)).toEqual([L, R, L, R, L, R]);

    // Step 3: ball 1 lands in bin 2, its bin.
    state = play(state, run);
    expect(state.landed[0]?.bin).toBe(1);
    expect(sidesOf(state)).toEqual([R, R, L, R, R, R]);
    expect(currentBall(state)).toBe(1);
    expect(scoreOf(state)).toBe(0);

    // Step 4: a select of a switch does nothing during the run.
    expect(transition(state, turn(5))).toBe(state);

    // Step 5: ball 2 lands in bin 3. This is a wrong run.
    state = play(state, run);
    expect(state.moves.at(-1)).toMatchObject({ type: "drop", ball: 1, isRight: false });
    expect(state.landed).toEqual([]);
    expect(sidesOf(state)).toEqual([L, R, L, R, L, R]);
    expect(currentBall(state)).toBe(0);
    expect(scoreOf(state)).toBe(1);

    // Step 6: turn row 2, switch 2 to the right.
    state = transition(state, turn(2));
    expect(sidesOf(state)).toEqual([L, R, R, R, L, R]);

    // Step 7: ball 1 takes the same path and lands in bin 2.
    state = play(state, run);
    expect(state.landed[0]?.bin).toBe(1);
    expect(state.landed[0]?.passes.map((pass) => pass.index)).toEqual([0, 1, 4]);

    // Step 8: ball 2 lands in bin 4. The puzzle is solved with 1 wrong run.
    state = play(state, run);
    expect(state.landed[1]?.bin).toBe(3);
    expect(state.landed[1]?.passes.map((pass) => pass.index)).toEqual([0, 2, 5]);
    expect(isSolved(state)).toBe(true);
    expect(scoreOf(state)).toBe(1);
  });

  // Rule: the example: "The start setting is not correct: ball 1 goes right three times and lands in bin 4."
  it("lands ball 1 of the example in bin 4 from the start", () => {
    const state = play(initialState(easy), run);
    expect(scoreOf(state)).toBe(1);
    expect(state.moves.at(-1)).toMatchObject({ type: "drop", ball: 0, isRight: false });
    expect(pathLine(state)).toMatchObject({ bin: 3 });
  });
});

describe("cascade machine score", () => {
  // Rule: "Score: each wrong run. 0 is a perfect solve."
  it("counts a wrong run", () => {
    expect(scoreOf(wrong)).toBe(1);
    expect(scoreOf(solved)).toBe(1);
  });

  it("gives 0 for a perfect solve", () => {
    // Row 2, switch 2 stays on the right. Ball 2 lands in bin 4.
    const perfect = play(initialState(easy), [turn(0), turn(2), turn(4), turn(2), ...run, ...run]);
    expect(isSolved(perfect)).toBe(true);
    expect(scoreOf(perfect)).toBe(0);
  });

  // Rule: "A ball that falls does not count until it lands." (the contract of "scoreOf")
  it("does not count a ball that falls", () => {
    const falling = transition(initialState(tiny), drop);
    expect(scoreOf(falling)).toBe(0);
    expect(scoreOf(transition(falling, land))).toBe(1);
  });

  // Rule: "A select on a locked switch does nothing and does not count."
  // Rule: "During a run, a select ... does nothing and does not count."
  it("does not count a select that does nothing", () => {
    let state = initialState(easy);
    state = play(state, [turn(1), turn(0), turn(0), reset, reset]);
    expect(scoreOf(state)).toBe(0);
    expect(scoreOf(play(running, [turn(1), turn(5), reset]))).toBe(0);
  });

  it("does not count a reset", () => {
    expect(scoreOf(play(initialState(easy), [turn(0), reset]))).toBe(0);
  });
});

const turnInput = (index: number): CascadeInput => ({ type: "turn", index });
const resetInput: CascadeInput = { type: "reset" };
const dropNow: CascadeInput = { type: "drop", instant: true };
const dropFall: CascadeInput = { type: "drop", instant: false };
const landInput: CascadeInput = { type: "land" };

function apply(start: Play, inputs: readonly CascadeInput[]): Play {
  return inputs.reduce((current, input) => applyInput(current, input), start);
}

// The reducer of the board, with a notice for the status.
describe("cascade applyInput", () => {
  it("starts with the start state and no notice", () => {
    const start = startPlay(easy);
    expect(start.notice).toBeNull();
    expect(start.game).toEqual(initialState(easy));
  });

  // Rule: "A select on a locked switch does nothing and does not count. The status says "This switch is locked.""
  it("keeps the game and tells a locked switch", () => {
    const start = startPlay(easy);
    const next = applyInput(start, turnInput(1));
    expect(next.game).toBe(start.game);
    expect(next.notice).toBe("locked");
  });

  it("gives the same object for the same notice again", () => {
    const locked = applyInput(startPlay(easy), turnInput(1));
    expect(applyInput(locked, turnInput(1))).toBe(locked);
  });

  // Rule: "The switches are fixed until the run ends. Drop ball 2."
  it("tells that the switches are fixed during a run", () => {
    const afterBall = apply(startPlay(easy), [turnInput(0), turnInput(2), turnInput(4), dropNow]);
    expect(phaseOf(afterBall.game)).toBe("running");
    const fixed = applyInput(afterBall, turnInput(5));
    expect(fixed.notice).toBe("fixed");
    expect(fixed.game).toBe(afterBall.game);
    expect(applyInput(fixed, resetInput)).toBe(fixed);
    expect(applyInput(afterBall, resetInput).notice).toBe("fixed");
  });

  it("changes the notice when the action changes", () => {
    const afterBall = apply(startPlay(easy), [turnInput(0), turnInput(2), turnInput(4), dropNow]);
    const locked = applyInput(afterBall, turnInput(1));
    expect(locked.notice).toBe("locked");
    expect(applyInput(locked, turnInput(5)).notice).toBe("fixed");
  });

  it("clears the notice when an input changes the game", () => {
    const locked = applyInput(startPlay(easy), turnInput(1));
    const turned = applyInput(locked, turnInput(0));
    expect(turned.notice).toBeNull();
    expect(sidesOf(turned.game)[0]).toBe(L);
  });

  it("clears the notice at a reset that changes the game", () => {
    const locked = apply(startPlay(easy), [turnInput(0), turnInput(1)]);
    expect(locked.notice).toBe("locked");
    expect(applyInput(locked, resetInput).notice).toBeNull();
  });

  // Rule: "When "reduce motion" is on, the ball lands at once".
  it("lands the ball at once for an instant drop", () => {
    const next = applyInput(startPlay(easy), dropNow);
    expect(next.game.falling).toBeNull();
    expect(next.game.moves.at(-1)).toMatchObject({ type: "drop", ball: 0 });
    expect(next.notice).toBeNull();
  });

  it("clears the notice at an instant drop", () => {
    const locked = applyInput(startPlay(easy), turnInput(1));
    expect(applyInput(locked, dropNow).notice).toBeNull();
  });

  // Rule: "During the fall, the status does not change."
  it("starts a fall and keeps the notice for a drop that is not instant", () => {
    const locked = applyInput(startPlay(easy), turnInput(1));
    const falling = applyInput(locked, dropFall);
    expect(phaseOf(falling.game)).toBe("falling");
    expect(falling.notice).toBe("locked");
  });

  // Rule: "A text of a select that did nothing, for example "This switch is locked.", also stays until the ball lands."
  it("clears the notice at the land", () => {
    const locked = applyInput(startPlay(easy), turnInput(1));
    const landed = apply(locked, [dropFall, landInput]);
    expect(phaseOf(landed.game)).not.toBe("falling");
    expect(landed.game.moves.at(-1)).toMatchObject({ type: "drop", ball: 0 });
    expect(landed.notice).toBeNull();
  });

  // Rule: "During the fall, the game ignores a select of a switch, "Drop ball" and "Reset switches"."
  it("gives the same object for an input during a fall", () => {
    const falling = applyInput(startPlay(easy), dropFall);
    for (const input of [turnInput(0), turnInput(1), resetInput, dropFall, dropNow]) {
      expect(applyInput(falling, input)).toBe(falling);
    }
    expect(phaseOf(falling.game)).toBe("falling");
  });

  it("gives the same object for a land when no ball falls", () => {
    const start = startPlay(easy);
    expect(applyInput(start, landInput)).toBe(start);
  });

  it("gives the same object for an input that is ignored", () => {
    const start = startPlay(easy);
    expect(applyInput(start, turnInput(9))).toBe(start);
    expect(applyInput(start, resetInput)).toBe(start);
    const locked = applyInput(start, turnInput(1));
    expect(applyInput(locked, resetInput)).toBe(locked);
  });

  // Rule: "After the solve, the game ignores each select of a switch, "Drop ball" and "Reset switches"."
  it("gives the same object for each input after the solve", () => {
    const fixed = apply(startPlay(easy), [turnInput(0), turnInput(4), dropNow, dropNow]);
    expect(isSolved(fixed.game)).toBe(true);
    for (const input of [turnInput(0), turnInput(1), resetInput, dropNow, dropFall, landInput]) {
      expect(applyInput(fixed, input)).toBe(fixed);
    }
  });

  // Rule: the example, steps 1 to 8, with the reducer of the board.
  it("plays the example with instant drops", () => {
    const state = apply(startPlay(easy), [
      turnInput(1),
      turnInput(0),
      turnInput(2),
      turnInput(4),
      dropNow,
      turnInput(5),
      dropNow,
      turnInput(2),
      dropNow,
      dropNow,
    ]);
    expect(isSolved(state.game)).toBe(true);
    expect(scoreOf(state.game)).toBe(1);
  });
});
