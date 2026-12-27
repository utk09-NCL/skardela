/* oxlint-disable max-lines -- one file holds the full state machine, with the comments that tell each rule. */
import type { GearsPuzzle, Teeth } from "./puzzle";
import {
  checkMarks,
  emptyPlacement,
  isCorrect,
  isSameItem,
  isSamePlacement,
  itemsOf,
  marksAfter,
  overlapOf,
  trayNow,
  traySizes,
  turnGears,
  type Board,
  type Item,
  type Placement,
  type Turn,
} from "./rules-check";

// The state machine of a Gears game. It is pure: no React, no logs and no other side effects.
// "transition" is the only way to change a game. It gets a state and an event, and it gives the next state.
// When the event is not possible in the state, it gives the same state object back.
// The UI uses "useReducer" with "applyInput", so each event applies to the latest state.
// The time of the turn is not in the machine. After 2 seconds, the UI sends "stop",
// or "applyInput" shows the result at once when "reduce motion" is on or unknown. See "## Motion" in "rules.md".
// Restart is not in the machine. The page starts the puzzle again with a new "initialState".

// One change of a gear: the teeth on the peg "peg" before and after it. "null" is an empty peg.
// A put has "from": null. A take off has "to": null. A replacement has two different numbers of teeth.
export type Change = {
  readonly peg: number;
  readonly from: Teeth | null;
  readonly to: Teeth | null;
};

// A move is an event that the board logs and that the status tells. The status tells the last move.
// A select and the start of a turn are not moves.
export type Move =
  // A change of a gear.
  | ({ readonly type: "gear" } & Change)
  // "Undo" took back a change. "from" is on the peg before the "Undo", and "to" is on the peg now.
  | ({ readonly type: "undo" } & Change)
  // A turn that stopped. "correct" is the number of correct marks. "isLocked" tells that the gears were locked.
  // "isRight" is "true" when all marks are correct. A turn with "isRight": false is a wrong turn.
  | {
      readonly type: "turn";
      readonly placement: Placement;
      readonly isLocked: boolean;
      readonly correct: number;
      readonly isRight: boolean;
    };

// The turn that the board shows. "result" is the result of "turnGears".
// "hasStopped" is "false" while the gears turn, and "true" after that.
export type ShownTurn = { readonly result: Turn; readonly hasStopped: boolean };

export type GameState = {
  // The board of the puzzle. It does not change.
  readonly board: Board;
  // The selected item, or "null" when no item is selected.
  readonly selected: Item | null;
  // The changes of the gears that "Undo" can take back, in order. "Undo" removes the last one.
  // They also give the placement of the gears now. See "placementOf".
  readonly changes: readonly Change[];
  // The turn that runs or that stopped, or "null" when the marks are at their start.
  // It stays after a wrong turn, until the next change of a gear or "Undo". After the solve, it always stays.
  readonly turn: ShownTurn | null;
  // All moves, in order. A new move goes at the end, and no move changes after that.
  readonly moves: readonly Move[];
};

// "placing": the board shows no turn. The player can change the gears.
// "turning": the gears turn.
// "wrong": a turn stopped, and one mark or more is not correct. The player can change the gears.
// "solved": a turn stopped, and all marks are correct. This phase is final: only a select changes the game.
export type Phase = "placing" | "turning" | "wrong" | "solved";

// "select": the player selects an item with a click or a tap, or moves the focus to it.
// "gear": the player selects the key of a size, or its number key. It applies to the selected peg.
// "undo": the player selects "Undo".
// "turn": the player selects "Turn handle".
// "stop": the handle gear completed its full turn.
export type GameEvent =
  | { readonly type: "select"; readonly item: Item }
  | { readonly type: "gear"; readonly teeth: Teeth }
  | { readonly type: "undo" }
  | { readonly type: "turn" }
  | { readonly type: "stop" };

// Why an event did nothing. The status tells it. See "## Edge cases" in "rules.md".
// The events "gear", "undo" and "turn" give a notice only in the phase "placing" or "wrong".
export type Notice =
  // "gear" with no selected item, or with the handle gear or a marked gear selected. "Select a peg first."
  | { readonly type: "no-peg" }
  // "gear" with no gear of that size in the tray. "No 12-tooth gear is in the tray. Take one off the board first."
  | { readonly type: "not-in-tray"; readonly teeth: Teeth }
  // "gear" for a gear that does not fit on the peg "peg". "item" is the result of "overlapOf".
  // "The 12-tooth gear does not fit on peg A. It overlaps marked gear 1."
  | {
      readonly type: "overlap";
      readonly teeth: Teeth;
      readonly peg: number;
      readonly item: Item;
    }
  // "undo" with no change to take back. "There is no change to undo."
  | { readonly type: "no-change" }
  // "turn" before all gears are on the board. "count" is the number of gears in the tray.
  // "Put all gears on the board first. 1 gear is in the tray."
  | { readonly type: "tray-not-empty"; readonly count: number }
  // "turn" with the same placement as the last wrong turn. See "isSamePlacement".
  // It is the last "turn" move, also when "Undo" or a change put its marks back to their start.
  // "Change a gear before the next turn."
  | { readonly type: "same" };

// What an event does in a state.
// - "change": the event changes the game:
//   "select" in each phase, of an item of the board that is not the selected item;
//   "gear" in the phase "placing" or "wrong", when a peg is selected, and that peg has a gear of the same size, or a
//   gear of that size is in the tray and fits on the peg;
//   "undo" in the phase "placing" or "wrong", when "changes" is not empty;
//   "turn" in the phase "placing" or "wrong", when all gears are on the board and the placement is not the placement
//   of the last wrong turn;
//   "stop" in the phase "turning".
// - A "Notice": the event does nothing, and the status tells why. When two notices are possible for "gear", the first
//   one in this order applies: "no-peg", "not-in-tray", "overlap".
// - "ignored": each other event. The status does not change. For example, "gear", "undo" and "turn" in the phase
//   "turning" or "solved", "select" of the selected item or of an item that is not on the board,
//   "stop" in a different phase than "turning", and "gear" with a size that is not in "traySizes".
export type Action = "change" | "ignored" | Notice;

// The state at the start: the board of the puzzle, no selected item, no changes, no turn and no moves.
export function initialState(puzzle: GearsPuzzle): GameState {
  return { board: puzzle, selected: null, changes: [], turn: null, moves: [] };
}

// The phase of the game, from the state. See "Phase".
export function phaseOf(state: GameState): Phase {
  const { board, turn } = state;
  if (turn === null) return "placing";
  if (!turn.hasStopped) return "turning";
  return isCorrect(board, turn.result) ? "solved" : "wrong";
}

// "true" when the phase is "solved".
export function isSolved(state: GameState): boolean {
  return phaseOf(state) === "solved";
}

// The score: the number to keep low. For Gears, it is the wrong turns: the "turn" moves with "isRight": false.
// See "## Score". 0 is a perfect solve. A turn that runs does not count until it stops.
export function scoreOf(state: GameState): number {
  return state.moves.filter((move) => move.type === "turn" && !move.isRight).length;
}

// The placement of the gears now, from "changes". See "Placement".
export function placementOf(state: GameState): Placement {
  let placement = emptyPlacement(state.board);
  for (const { peg, to } of state.changes) placement = placement.with(peg, to);
  return placement;
}

// The hour that each mark shows, from 1 to 12. One item for each marked gear.
// In the phases "wrong" and "solved", it is the result of "marksAfter".
// In the phases "placing" and "turning", it is the hour at the start. The UI animates the marks during the turn.
export function marksOf(state: GameState): readonly number[] {
  const { board, turn } = state;
  return turn?.hasStopped === true
    ? marksAfter(board, turn.result)
    : board.marked.map((gear) => gear.mark);
}

// What each marked gear shows: "true" for ✓, "false" for ✗, and "null" for no sign.
// In the phases "wrong" and "solved", it is the result of "checkMarks".
// In the phases "placing" and "turning", each item is "null".
export function resultsOf(state: GameState): readonly (boolean | null)[] {
  const { board, turn } = state;
  return turn?.hasStopped === true ? checkMarks(board, turn.result) : board.marked.map(() => null);
}

// The number for "Correct marks: 1 of 2." on the board: the items of "resultsOf" with "true".
// While the gears turn, it is the number from before the turn: 0. After a wrong turn, a new turn is possible only after
// a change of a gear, thus the number before each turn is 0.
export function correctCountOf(state: GameState): number {
  return resultsOf(state).filter((result) => result === true).length;
}

// What the key of a gear does in the phase "placing" or "wrong".
function gearAction(state: GameState, teeth: Teeth): Action {
  const { board, selected } = state;
  if (!traySizes(board).includes(teeth)) return "ignored";
  if (selected?.type !== "peg") return { type: "no-peg" };
  const peg = selected.index;
  const placement = placementOf(state);
  if (placement[peg] === teeth) return "change";
  if (!trayNow(board, placement).includes(teeth)) return { type: "not-in-tray", teeth };
  const item = overlapOf(board, placement, peg, teeth);
  return item === null ? "change" : { type: "overlap", teeth, peg, item };
}

// What "Turn handle" does in the phase "placing" or "wrong". In these phases, each turn before it was wrong.
function turnAction(state: GameState): Action {
  const placement = placementOf(state);
  const count = trayNow(state.board, placement).length;
  if (count > 0) return { type: "tray-not-empty", count };
  const last = state.moves.findLast((move) => move.type === "turn");
  const isSame = last !== undefined && isSamePlacement(last.placement, placement);
  return isSame ? { type: "same" } : "change";
}

// What the event does in the state. See "Action". "transition" uses it, thus the UI and the machine always agree.
export function actionOf(state: GameState, event: GameEvent): Action {
  const { board, selected } = state;
  if (event.type === "select") {
    const { item } = event;
    const isOnBoard = itemsOf(board).some((other) => isSameItem(item, other));
    const isSelected = selected !== null && isSameItem(item, selected);
    return isOnBoard && !isSelected ? "change" : "ignored";
  }
  const phase = phaseOf(state);
  if (event.type === "stop") return phase === "turning" ? "change" : "ignored";
  if (phase === "turning" || phase === "solved") return "ignored";
  switch (event.type) {
    case "gear":
      return gearAction(state, event.teeth);
    case "undo":
      return state.changes.length === 0 ? { type: "no-change" } : "change";
    case "turn":
      return turnAction(state);
  }
}

// The state after a gear goes on the peg "peg", or goes off it.
function changeGear(state: GameState, peg: number, teeth: Teeth): GameState {
  const from = placementOf(state)[peg] ?? null;
  const change: Change = { peg, from, to: from === teeth ? null : teeth };
  return {
    ...state,
    changes: [...state.changes, change],
    turn: null,
    moves: [...state.moves, { type: "gear", ...change }],
  };
}

// The state after "Undo". The last change goes back, thus "from" and "to" of the move are "to" and "from" of the change.
function undoChange(state: GameState): GameState {
  const last = state.changes.at(-1);
  if (last === undefined) return state;
  return {
    ...state,
    changes: state.changes.slice(0, -1),
    turn: null,
    moves: [...state.moves, { type: "undo", peg: last.peg, from: last.to, to: last.from }],
  };
}

// The state after the turn stops. It shows the result, and it adds the move of the turn.
function stopTurn(state: GameState, result: Turn): GameState {
  const { board } = state;
  const move: Move = {
    type: "turn",
    placement: placementOf(state),
    isLocked: result.isLocked,
    correct: checkMarks(board, result).filter(Boolean).length,
    isRight: isCorrect(board, result),
  };
  return { ...state, turn: { result, hasStopped: true }, moves: [...state.moves, move] };
}

// The only way to change a game. Each event with the action "change" changes the game:
// - "select": "selected" changes to the item. Nothing else changes, and it adds no move.
// - "gear": a gear of that size goes on the selected peg. A gear of a different size on that peg goes back to the tray.
//   When a gear of the same size is on the peg, that gear goes off the board. It adds one change to "changes" and one
//   "gear" move. "turn" changes to "null". The peg stays selected.
// - "undo": it removes the last change from "changes", and it adds an "undo" move. "turn" changes to "null".
//   Thus after a wrong turn, one "undo" puts the marks back to their start and takes back the last change.
// - "turn": "turn" changes to the result of "turnGears". When the gears are locked, the turn stops at once.
// - "stop": the turn stops: "hasStopped" changes to "true".
// When a turn stops, it adds one "turn" move. The phase is then "solved" or "wrong".
// Each event with a different action gives the same state object back, so React does not render again.
export function transition(state: GameState, event: GameEvent): GameState {
  if (actionOf(state, event) !== "change") return state;
  switch (event.type) {
    case "select":
      return { ...state, selected: event.item };
    case "gear":
      return state.selected?.type === "peg"
        ? changeGear(state, state.selected.index, event.teeth)
        : state;
    case "undo":
      return undoChange(state);
    case "turn": {
      const result = turnGears(state.board, placementOf(state));
      return result.isLocked
        ? stopTurn(state, result)
        : { ...state, turn: { result, hasStopped: false } };
    }
    case "stop":
      return state.turn === null ? state : stopTurn(state, state.turn.result);
  }
}

// The state of the board: the game of the machine, and the notice that only the status needs.
export type Play = {
  readonly game: GameState;
  // Why the last event did nothing, or "null". The status then tells the notice, not the last move.
  readonly notice: Notice | null;
};

// An event from the UI. It is a "GameEvent" of the machine, but a turn also tells if the result shows at once.
// "instant" is "true" when "reduce motion" is on or unknown.
export type GearsInput =
  | Exclude<GameEvent, { readonly type: "turn" }>
  | { readonly type: "turn"; readonly instant: boolean };

// The play at the start: "initialState" of the puzzle and no notice.
export function startPlay(puzzle: GearsPuzzle): Play {
  return { game: initialState(puzzle), notice: null };
}

// "true" when the two notices give the same status text.
function isSameNotice(notice: Notice, other: Notice | null): boolean {
  if (notice.type === "not-in-tray" && other?.type === "not-in-tray") {
    return notice.teeth === other.teeth;
  }
  if (notice.type === "overlap" && other?.type === "overlap") {
    return (
      notice.teeth === other.teeth &&
      notice.peg === other.peg &&
      isSameItem(notice.item, other.item)
    );
  }
  if (notice.type === "tray-not-empty" && other?.type === "tray-not-empty") {
    return notice.count === other.count;
  }
  return notice.type === other?.type;
}

// The reducer of the board. "transition" applies the rules. This function adds two parts:
// - A "turn" with "instant": true that starts a turn also stops it in the same input.
//   The game is then the same as after the "stop" event.
// - The notice:
//   An input that adds a move gives "notice": null.
//   An input that changes the game but adds no move keeps the notice: a select and the start of a turn.
//   Thus a select does not change the status, and the status does not change during the turn.
//   An input whose action is a notice keeps that notice in "notice". The game does not change.
//   When "notice" is already equal to that notice, it gives the same object back.
//   An input with the action "ignored" gives the same object back.
export function applyInput(current: Play, input: GearsInput): Play {
  const event: GameEvent = input.type === "turn" ? { type: "turn" } : input;
  const changed = transition(current.game, event);
  if (changed !== current.game) {
    // "stop" does nothing after a turn with locked gears, because that turn already stopped.
    const isInstant = input.type === "turn" && input.instant;
    const game = isInstant ? transition(changed, { type: "stop" }) : changed;
    const hasMove = game.moves.length > current.game.moves.length;
    return { game, notice: hasMove ? null : current.notice };
  }
  const action = actionOf(current.game, event);
  if (typeof action === "string" || isSameNotice(action, current.notice)) return current;
  return { ...current, notice: action };
}
