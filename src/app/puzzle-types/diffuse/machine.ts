/* oxlint-disable max-lines -- one file holds the full state machine, with the comments that tell each rule. */
import type { DiffusePuzzle, DropId } from "./puzzle";
import {
  checkMarks,
  isCorrect,
  isSamePlacement,
  readBoard,
  spreadDrops,
  type Board,
  type Colours,
  type Placement,
} from "./rules-check";

// The state machine of a Diffuse game. It is pure: no React, no logs and no other side effects.
// "transition" is the only way to change a game. It gets a state and an event, and it gives the next state.
// When the event is not possible in the state, it gives the same state object back.
// The UI uses "useReducer" with "applyInput", so each event applies to the latest state.
// The time of the turns is not in the machine. During a spread, the UI sends "next" each 300 ms,
// or "applyInput" shows the last turn at once when "reduce motion" is on or unknown. See "## Motion" in "rules.md".
// Restart is not in the machine. The page starts the puzzle again with a new "initialState".

// One change of a drop: a put, a move or a take off. "from" and "to" are indexes of hexagons.
// "null" tells that the drop is not on the board. A put has "from": null. A take off has "to": null.
export type Change = {
  readonly drop: DropId;
  readonly from: number | null;
  readonly to: number | null;
};

// A move is an event that the board logs and that the status tells. The status tells the last move.
// A select, the start of a spread and a turn that is not the last turn are not moves.
export type Move =
  // A change of a drop.
  | ({ readonly type: "drop" } & Change)
  // "Undo" took back a change. "from" is the place of the drop before the "Undo", and "to" is its place now.
  | ({ readonly type: "undo" } & Change)
  // A spread that stopped. "turn" is its last turn. "matches" is the number of marks with ✓.
  // "isRight" is "true" when all marks match. A spread with "isRight": false is a wrong spread.
  | {
      readonly type: "spread";
      readonly placement: Placement;
      readonly turn: number;
      readonly matches: number;
      readonly isRight: boolean;
    };

// The spread that the board shows. "turns" is the result of "spreadDrops".
// "turn" is the turn that shows now, from 0 to the last turn. The spread stops when "turn" is the last turn.
export type Spread = { readonly turns: readonly Colours[]; readonly turn: number };

export type GameState = {
  // The board of the puzzle. It does not change.
  readonly board: Board;
  // The index of the selected hexagon, or "null" when no hexagon is selected.
  readonly selected: number | null;
  // The changes of the drops that "Undo" can take back, in order. "Undo" removes the last one.
  // They also give the placement of the drops now. See "placementOf".
  readonly changes: readonly Change[];
  // The spread that runs or that stopped, or "null" when the board shows no spread.
  // It stays after a wrong spread, until the next change of a drop or "Undo". After the solve, it always stays.
  readonly spread: Spread | null;
  // All moves, in order. A new move goes at the end, and no move changes after that.
  readonly moves: readonly Move[];
};

// "placing": the board shows no spread. The player can change the drops.
// "spreading": a spread runs, and its last turn does not show yet.
// "wrong": a spread stopped, and one mark or more does not match. The player can change the drops.
// "solved": a spread stopped, and all marks match. This phase is final: only a select changes the game.
export type Phase = "placing" | "spreading" | "wrong" | "solved";

// "select": the player selects a hexagon with a click or a tap, or moves the focus to it.
// "drop": the player selects the key of a drop, or its number key. It applies to the selected hexagon.
// "undo": the player selects "Undo".
// "spread": the player selects "Spread".
// "next": the next turn of the spread shows.
export type GameEvent =
  | { readonly type: "select"; readonly index: number }
  | { readonly type: "drop"; readonly drop: DropId }
  | { readonly type: "undo" }
  | { readonly type: "spread" }
  | { readonly type: "next" };

// Why an event did nothing. The status tells it. See "## Edge cases" in "rules.md".
// The events "drop", "undo" and "spread" give a notice only in the phase "placing" or "wrong".
export type Notice =
  // "drop" with no selected hexagon. "Select a hexagon first."
  | { readonly type: "no-hexagon" }
  // "drop" on a wall. "A drop cannot go on a wall."
  | { readonly type: "wall" }
  // "drop" on a marked hexagon. "A drop cannot go on a mark."
  | { readonly type: "mark" }
  // "drop" on a hexagon with a different drop. "drop" is the drop on it. "This hexagon has the blue drop."
  | { readonly type: "taken"; readonly drop: DropId }
  // "undo" with no change to take back. "There is no change to undo."
  | { readonly type: "no-change" }
  // "spread" before all drops are on the board. "drop" is the first missing drop in the order of the keys.
  // "Put the blue drop on the board first."
  | { readonly type: "missing"; readonly drop: DropId }
  // "spread" with the same placement as the last wrong spread. See "isSamePlacement".
  // It is the last "spread" move, also when "Undo" or a change cleared its colours.
  // "Change a drop before the next spread."
  | { readonly type: "same" };

// What an event does in a state.
// - "change": the event changes the game:
//   "select" in each phase, on a hexagon that is not the selected hexagon;
//   "drop" in the phase "placing" or "wrong", when the selected hexagon is not a wall, has no mark and has no
//   different drop;
//   "undo" in the phase "placing" or "wrong", when "changes" is not empty;
//   "spread" in the phase "placing" or "wrong", when all drops are on the board and the placement is not the
//   placement of the last wrong spread;
//   "next" in the phase "spreading".
// - A "Notice": the event does nothing, and the status tells why.
// - "ignored": each other event. The status does not change. For example, "drop", "undo" and "spread" in the phase
//   "spreading" or "solved", "select" of the selected hexagon or of an index that is not a hexagon,
//   and "drop" with a drop that the level does not have.
export type Action = "change" | "ignored" | Notice;

// The state at the start: the board of the puzzle ("readBoard"), no selected hexagon, no changes, no spread
// and no moves.
export function initialState(puzzle: DiffusePuzzle): GameState {
  return { board: readBoard(puzzle), selected: null, changes: [], spread: null, moves: [] };
}

// The phase of the game, from the state. See "Phase".
export function phaseOf(state: GameState): Phase {
  const { board, spread } = state;
  if (spread === null) return "placing";
  if (spread.turn < spread.turns.length - 1) return "spreading";
  return isCorrect(board, coloursOf(state)) ? "solved" : "wrong";
}

// "true" when the phase is "solved".
export function isSolved(state: GameState): boolean {
  return phaseOf(state) === "solved";
}

// The score: the number to keep low. For Diffuse, it is the wrong spreads: the "spread" moves with "isRight": false.
// See "## Score". 0 is a perfect solve. A spread that runs does not count until it stops.
export function scoreOf(state: GameState): number {
  return state.moves.filter((move) => move.type === "spread" && !move.isRight).length;
}

// The placement of the drops now, from "changes". See "Placement".
export function placementOf(state: GameState): Placement {
  const placement: Partial<Record<DropId, number>> = {};
  for (const { drop, to } of state.changes) {
    if (to === null) delete placement[drop];
    else placement[drop] = to;
  }
  return placement;
}

// The drop on the hexagon "index", or "null" when no drop is on it.
export function dropAt(state: GameState, index: number): DropId | null {
  const placement = placementOf(state);
  return state.board.drops.find((drop) => placement[drop] === index) ?? null;
}

// The turn for "Turn: 3." on the board: "turn" of the spread, or 0 when the board shows no spread.
export function turnOf(state: GameState): number {
  return state.spread?.turn ?? 0;
}

// The colours that the board shows now: the colours of the turn that shows.
// When the board shows no spread, each item is "null", also for the hexagon of a drop. "dropAt" gives the drops.
export function coloursOf(state: GameState): Colours {
  return state.spread?.turns[state.spread.turn] ?? state.board.marks.map(() => null);
}

// What each mark shows: the result of "checkMarks" for the last turn, in the phases "wrong" and "solved".
// In the phases "placing" and "spreading", each item is "null", because the marks show no ✓ and no ✗.
export function resultsOf(state: GameState): readonly (boolean | null)[] {
  const phase = phaseOf(state);
  return phase === "wrong" || phase === "solved"
    ? checkMarks(state.board, coloursOf(state))
    : state.board.marks.map(() => null);
}

// What the key of a drop does in the phase "placing" or "wrong".
function dropAction(state: GameState, drop: DropId): Action {
  const { board, selected } = state;
  if (!board.drops.includes(drop)) return "ignored";
  if (selected === null) return { type: "no-hexagon" };
  if (board.walls[selected] === true) return { type: "wall" };
  if ((board.marks[selected] ?? null) !== null) return { type: "mark" };
  const other = dropAt(state, selected);
  return other === null || other === drop ? "change" : { type: "taken", drop: other };
}

// What "Spread" does in the phase "placing" or "wrong". In these phases, each spread before it was wrong.
function spreadAction(state: GameState): Action {
  const { board, moves } = state;
  const placement = placementOf(state);
  const missing = board.drops.find((drop) => placement[drop] === undefined);
  if (missing !== undefined) return { type: "missing", drop: missing };
  const last = moves.findLast((move) => move.type === "spread");
  const isSame = last !== undefined && isSamePlacement(board, last.placement, placement);
  return isSame ? { type: "same" } : "change";
}

// What the event does in the state. See "Action". "transition" uses it, thus the UI and the machine always agree.
export function actionOf(state: GameState, event: GameEvent): Action {
  const { board, selected } = state;
  if (event.type === "select") {
    const { index } = event;
    const isHexagon = Number.isInteger(index) && index >= 0 && index < board.marks.length;
    return isHexagon && index !== selected ? "change" : "ignored";
  }
  const phase = phaseOf(state);
  if (event.type === "next") return phase === "spreading" ? "change" : "ignored";
  if (phase === "spreading" || phase === "solved") return "ignored";
  switch (event.type) {
    case "drop":
      return dropAction(state, event.drop);
    case "undo":
      return state.changes.length === 0 ? { type: "no-change" } : "change";
    case "spread":
      return spreadAction(state);
  }
}

// The state after "Undo". The last change goes back, thus "from" and "to" of the move are "to" and "from" of the change.
function undoChange(state: GameState): GameState {
  const last = state.changes.at(-1);
  if (last === undefined) return state;
  return {
    ...state,
    changes: state.changes.slice(0, -1),
    spread: null,
    moves: [...state.moves, { type: "undo", drop: last.drop, from: last.to, to: last.from }],
  };
}

// The state that shows the turn "turn" of a spread. The last turn stops the spread and adds its move.
function showTurn(state: GameState, turns: readonly Colours[], turn: number): GameState {
  const shown: GameState = { ...state, spread: { turns, turn } };
  if (turn < turns.length - 1) return shown;
  const { board } = state;
  const colours = coloursOf(shown);
  const move: Move = {
    type: "spread",
    placement: placementOf(state),
    turn,
    matches: checkMarks(board, colours).filter((isMatch) => isMatch === true).length,
    isRight: isCorrect(board, colours),
  };
  return { ...shown, moves: [...state.moves, move] };
}

// The only way to change a game. Each event with the action "change" changes the game:
// - "select": "selected" changes to the hexagon. Nothing else changes, and it adds no move.
// - "drop": the drop goes on the selected hexagon, or moves to it. When the same drop is already on it, the drop
//   goes off the board. It adds the change to "changes", and it adds a "drop" move. "spread" changes to "null".
//   The hexagon stays selected.
// - "undo": it removes the last change from "changes", and it adds an "undo" move. "spread" changes to "null".
//   Thus after a wrong spread, one "undo" clears the colours and takes back the last change.
// - "spread": "spread" changes to the result of "spreadDrops" at turn 0. When the last turn is turn 0, the spread
//   stops at once.
// - "next": "turn" of the spread changes to the next turn. When it is the last turn, the spread stops.
// When a spread stops, it adds one "spread" move. The phase is then "solved" or "wrong".
// Each event with a different action gives the same state object back, so React does not render again.
export function transition(state: GameState, event: GameEvent): GameState {
  if (actionOf(state, event) !== "change") return state;
  switch (event.type) {
    case "select":
      return { ...state, selected: event.index };
    case "drop": {
      const from = placementOf(state)[event.drop] ?? null;
      const to = from === state.selected ? null : state.selected;
      const change: Change = { drop: event.drop, from, to };
      return {
        ...state,
        changes: [...state.changes, change],
        spread: null,
        moves: [...state.moves, { type: "drop", ...change }],
      };
    }
    case "undo":
      return undoChange(state);
    case "spread":
      return showTurn(state, spreadDrops(state.board, placementOf(state)), 0);
    case "next":
      return state.spread === null
        ? state
        : showTurn(state, state.spread.turns, state.spread.turn + 1);
  }
}

// The state of the board: the game of the machine, and the notice that only the status needs.
export type Play = {
  readonly game: GameState;
  // Why the last event did nothing, or "null". The status then tells the notice, not the last move.
  readonly notice: Notice | null;
};

// An event from the UI. It is a "GameEvent" of the machine, but a spread also tells if the last turn shows at once.
// "instant" is "true" when "reduce motion" is on or unknown.
export type DiffuseInput =
  | Exclude<GameEvent, { readonly type: "spread" }>
  | { readonly type: "spread"; readonly instant: boolean };

// The play at the start: "initialState" of the puzzle and no notice.
export function startPlay(puzzle: DiffusePuzzle): Play {
  return { game: initialState(puzzle), notice: null };
}

// The state after all "next" events of the spread.
function showLastTurn(game: GameState): GameState {
  let state = game;
  while (phaseOf(state) === "spreading") state = transition(state, { type: "next" });
  return state;
}

// "true" when the two notices give the same status text.
function isSameNotice(notice: Notice, other: Notice | null): boolean {
  const dropOf = (item: Notice) => ("drop" in item ? item.drop : null);
  return other !== null && notice.type === other.type && dropOf(notice) === dropOf(other);
}

// The reducer of the board. "transition" applies the rules. This function adds two parts:
// - A "spread" with "instant": true that starts a spread also shows its last turn in the same input.
//   The game is then the same as after all "next" events.
// - The notice:
//   An input that adds a move gives "notice": null.
//   An input that changes the game but adds no move keeps the notice: a select, the start of a spread and a turn that
//   is not the last turn. Thus a select does not change the status, and the status does not change during the spread.
//   An input whose action is a notice keeps that notice in "notice". The game does not change.
//   When "notice" is already equal to that notice, it gives the same object back.
//   An input with the action "ignored" gives the same object back.
export function applyInput(current: Play, input: DiffuseInput): Play {
  const event: GameEvent = input.type === "spread" ? { type: "spread" } : input;
  const changed = transition(current.game, event);
  if (changed !== current.game) {
    const game = input.type === "spread" && input.instant ? showLastTurn(changed) : changed;
    const hasMove = game.moves.length > current.game.moves.length;
    return { game, notice: hasMove ? null : current.notice };
  }
  const action = actionOf(current.game, event);
  if (typeof action === "string" || isSameNotice(action, current.notice)) return current;
  return { ...current, notice: action };
}
