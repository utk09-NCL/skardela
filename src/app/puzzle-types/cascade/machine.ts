import type { CascadePuzzle } from "./puzzle";
import {
  dropBall,
  flip,
  readBoard,
  startSetting,
  type Board,
  type Drop,
  type Side,
} from "./rules-check";

// The state machine of a Cascade game. It is pure: no React, no logs and no other side effects.
// "transition" is the only way to change a game. It gets a state and an event, and it gives the next state.
// When the event is not possible in the state, it gives the same state object back.
// The UI uses "useReducer" with "applyInput", so each event applies to the latest state.
// The fall animation is not in the machine. The UI sends "land" at the end of the fall,
// or "applyInput" lands the ball at once when "reduce motion" is on or unknown. See "## Motion" in "rules.md".
// Restart is not in the machine. The page starts the puzzle again with a new "initialState".
// Balls and bins count from 0, as in "rules-check.ts". "Ball 1" in "rules.md" is ball 0.

// A move is an event that changed the game. The board logs each move, and the status tells the last move.
export type Move =
  // A turn of a switch. "side" is the side of the switch after the turn.
  | { readonly type: "turn"; readonly index: number; readonly side: Side }
  // "Reset switches": each switch that is not locked turned to the right.
  | { readonly type: "reset" }
  // A ball that landed. "drop" is its way, its bin and the sides of the switches after it.
  // "isRight" is "true" when the ball landed in its bin. A drop with "isRight": false is a wrong run.
  | {
      readonly type: "drop";
      readonly ball: number;
      readonly drop: Drop;
      readonly isRight: boolean;
    };

export type GameState = {
  // The board of the puzzle. It does not change.
  readonly board: Board;
  // The setting that the player makes, in the order of "switchIndex": the sides at the start of a run.
  // A turn and a reset change it. A drop does not change it.
  // Thus after a wrong run, each switch goes back to this side. See "## Rules".
  readonly setting: readonly Side[];
  // The balls of the run that landed in their bins, in order: item k is the drop of ball k.
  // It is empty before the first drop of a run and after a wrong run.
  readonly landed: readonly Drop[];
  // The drop of the ball that falls now, or "null" when no ball falls.
  readonly falling: Drop | null;
  // All moves, in order. A new move goes at the end, and no move changes after that.
  readonly moves: readonly Move[];
};

// "setting": no ball falls and no ball of the run landed. The player can turn the switches and drop ball 0.
// "running": one or more balls of the run landed in their bins, and no ball falls. The switches are fixed.
// "falling": a ball falls. The game ignores each event except "land".
// "solved": each ball landed in its bin. This phase is final: no event changes the game.
export type Phase = "setting" | "running" | "falling" | "solved";

// "turn": the player selects the switch "index" with a click, a tap, Enter or Space.
// "reset": the player selects "Reset switches".
// "drop": the player selects "Drop ball".
// "land": the fall of the ball ended.
export type GameEvent =
  | { readonly type: "turn"; readonly index: number }
  | { readonly type: "reset" }
  | { readonly type: "drop" }
  | { readonly type: "land" };

// What an event does in a state. See "## Rules" and "## Edge cases" in "rules.md".
// - "change": the event changes the game:
//   "turn" in the phase "setting" on a switch that is not locked;
//   "reset" in the phase "setting" when a switch that is not locked points left;
//   "drop" in the phase "setting" or "running";
//   "land" in the phase "falling".
// - "locked": "turn" on a locked switch, in the phase "setting" or "running". The status says "This switch is locked."
// - "fixed": "turn" on a switch that is not locked, or "reset", in the phase "running".
//   The status says for example "The switches are fixed until the run ends. Drop ball 2."
// - "ignored": each other event. The status does not change. For example, each event after the solve,
//   each event except "land" during a fall, a "turn" with an "index" that is not a switch,
//   and "reset" when each switch that is not locked already points right.
export type Action = "change" | "locked" | "fixed" | "ignored";

// What a bin shows. See "## Screen reader": "Bin 2, for ball 1, ball 1 is in it" or "Bin 1, no ball".
export type BinView = {
  // The ball that must land in this bin, or "null" when no ball must land in it.
  readonly ball: number | null;
  // "true" when its ball is in it: the ball landed in its bin during this run, or the puzzle is solved.
  readonly hasBall: boolean;
};

// The state at the start: the board of the puzzle ("readBoard"), the setting "startSetting", no ball that landed,
// no ball that falls, and no moves. It uses only "switches" and "bins". It does not check the rows, the balls
// or the locks of the level, thus a test can use a small board.
export function initialState(puzzle: CascadePuzzle): GameState {
  const board = readBoard(puzzle.switches, puzzle.bins);
  return { board, setting: startSetting(board), landed: [], falling: null, moves: [] };
}

// The phase of the game, from the state. See "Phase".
export function phaseOf(state: GameState): Phase {
  if (state.landed.length === state.board.targets.length) return "solved";
  if (state.falling !== null) return "falling";
  return state.landed.length > 0 ? "running" : "setting";
}

// "true" when the phase is "solved": each ball of the board landed in its bin during one run.
// See "## Rules": "A ball that lands in its bin stays there. When it is the last ball, the puzzle is solved."
export function isSolved(state: GameState): boolean {
  return phaseOf(state) === "solved";
}

// The score: the number to keep low. For Cascade, it is the wrong runs: the "drop" moves with "isRight": false.
// See "## Score". 0 is a perfect solve. A ball that falls does not count until it lands.
export function scoreOf(state: GameState): number {
  return state.moves.filter((move) => move.type === "drop" && !move.isRight).length;
}

// The ball for "Ball: 1 of 2." on the board, from 0: the ball that falls during a fall, the next ball to drop
// before a fall, and the last ball after the solve. See "## Screen reader":
// "During the fall, the board shows the ball that falls. The number changes when the ball lands."
export function currentBall(state: GameState): number {
  return isSolved(state) ? state.board.targets.length - 1 : state.landed.length;
}

// The sides that the switches show now, in the order of "switchIndex".
// In the phase "setting", it is "setting". In the phase "running" or "solved", it is "after" of the last ball that
// landed. During a fall, it is the sides before the fall: the UI shows the flips of the ball that falls.
export function sidesOf(state: GameState): readonly Side[] {
  return state.landed.at(-1)?.after ?? state.setting;
}

// What each bin shows, from bin 0. See "BinView".
export function binsOf(state: GameState): readonly BinView[] {
  const { rows, targets } = state.board;
  return Array.from({ length: rows + 1 }, (_, bin) => {
    const ball = targets.indexOf(bin);
    // The balls of "landed" are the balls 0, 1, 2 and so on, each in its bin.
    return ball === -1
      ? { ball: null, hasBall: false }
      : { ball, hasBall: ball < state.landed.length };
  });
}

// The drop of the ball whose path line the board shows, or "null" when the board shows no line.
// It is the drop of the last move when that move is a "drop" move and no ball falls.
// See "## Motion": "The line stays until the next drop, the next turn of a switch or "Reset switches"."
// After a wrong run, it is the drop of the wrong ball.
export function pathLine(state: GameState): Drop | null {
  const move = state.moves.at(-1);
  return state.falling === null && move?.type === "drop" ? move.drop : null;
}

// What the event does in the state. See "Action". "transition" uses it, thus the UI and the machine always agree.
export function actionOf(state: GameState, event: GameEvent): Action {
  const phase = phaseOf(state);
  if (phase === "solved") return "ignored";
  if (phase === "falling") return event.type === "land" ? "change" : "ignored";
  switch (event.type) {
    case "turn": {
      const { index } = event;
      if (!Number.isInteger(index) || index < 0 || index >= state.board.locks.length) {
        return "ignored";
      }
      if (state.board.locks[index] !== null) return "locked";
      return phase === "setting" ? "change" : "fixed";
    }
    case "reset": {
      if (phase === "running") return "fixed";
      const isRight = state.setting.every(
        (side, index) => side === "right" || state.board.locks[index] !== null,
      );
      return isRight ? "ignored" : "change";
    }
    case "drop":
      return "change";
    case "land":
      return "ignored";
  }
}

// The only way to change a game. Each event with the action "change" changes the game:
// - "turn": the side of the switch in "setting" changes to the other side. It adds a "turn" move.
// - "reset": each switch in "setting" that is not locked changes to "right". It adds a "reset" move.
// - "drop": "falling" changes to "dropBall" of the board with "sidesOf". It adds no move.
// - "land": "falling" changes to "null", and it adds a "drop" move for ball "landed.length".
//   When the ball landed in its bin, its drop goes at the end of "landed".
//   When it landed in a different bin, "landed" changes to an empty list: the run ends, and the balls leave the bins.
// Each event with a different action gives the same state object back, so React does not render again.
export function transition(state: GameState, event: GameEvent): GameState {
  if (actionOf(state, event) !== "change") return state;
  switch (event.type) {
    case "turn": {
      const side = flip(state.setting[event.index] ?? "right");
      return {
        ...state,
        setting: state.setting.with(event.index, side),
        moves: [...state.moves, { type: "turn", index: event.index, side }],
      };
    }
    case "reset":
      return {
        ...state,
        setting: state.setting.map((side, index) =>
          state.board.locks[index] === null ? "right" : side,
        ),
        moves: [...state.moves, { type: "reset" }],
      };
    case "drop":
      return { ...state, falling: dropBall(state.board, sidesOf(state)) };
    case "land":
      return land(state);
  }
}

// The end of a fall. The ball of the fall is the next ball of the run. "transition" calls it only during a fall.
// A ball in its bin stays there. A ball in a different bin ends the run: the balls leave the bins,
// and the switches go back to "setting", their sides at the start of the run.
function land(state: GameState): GameState {
  const { falling } = state;
  if (falling === null) return state;
  const ball = state.landed.length;
  const isRight = falling.bin === state.board.targets[ball];
  return {
    ...state,
    landed: isRight ? [...state.landed, falling] : [],
    falling: null,
    moves: [...state.moves, { type: "drop", ball, drop: falling, isRight }],
  };
}

// The action of an event that does nothing, but that the status tells. See "Action".
export type Notice = "locked" | "fixed";

// The state of the board: the game of the machine, and the notice that only the status needs.
export type Play = {
  readonly game: GameState;
  // The action of the last event when it was "locked" or "fixed". The status then tells why nothing changed.
  // It is "null" at the start and after each event that changed the game, except a drop that starts a fall:
  // the notice stays until the ball lands. See "## Screen reader": "During the fall, the status does not change."
  readonly notice: Notice | null;
};

// An event from the UI. It is a "GameEvent" of the machine, but a drop also tells if the ball lands at once.
// "instant" is "true" when "reduce motion" is on or unknown.
export type CascadeInput =
  | { readonly type: "turn"; readonly index: number }
  | { readonly type: "reset" }
  | { readonly type: "drop"; readonly instant: boolean }
  | { readonly type: "land" };

// The play at the start: "initialState" of the puzzle and no notice.
export function startPlay(puzzle: CascadePuzzle): Play {
  return { game: initialState(puzzle), notice: null };
}

// "true" for an action that does nothing, but that the status tells.
function isNotice(action: Action): action is Notice {
  return action === "locked" || action === "fixed";
}

// The event of the machine for an input of the UI.
function eventOf(input: CascadeInput): GameEvent {
  return input.type === "drop" ? { type: "drop" } : input;
}

// The reducer of the board. "transition" applies the rules. This function adds two parts:
// - A "drop" with "instant": true also lands the ball in the same input, thus the ball lands at once.
//   A drop that the machine ignores does not land a ball that falls.
// - The notice: an input that changes the game gives the new game and "notice": null.
//   But a "drop" with "instant": false keeps the notice, and the "land" input after it gives "notice": null.
//   Thus the status does not change during the fall.
//   An input with the action "locked" or "fixed" keeps that action in "notice". The game does not change.
//   When "notice" already has that action, it gives the same object back.
//   An input with the action "ignored" gives the same object back.
export function applyInput(current: Play, input: CascadeInput): Play {
  const event = eventOf(input);
  const changed = transition(current.game, event);
  if (changed !== current.game) {
    if (input.type !== "drop") return { game: changed, notice: null };
    // rules.md: "A text of a select that did nothing, for example "This switch is locked.", also stays until the
    // ball lands."
    return input.instant
      ? { game: transition(changed, { type: "land" }), notice: null }
      : { ...current, game: changed };
  }
  const action = actionOf(current.game, event);
  if (!isNotice(action) || current.notice === action) return current;
  return { ...current, notice: action };
}
