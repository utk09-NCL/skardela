import type { BurrowPuzzle } from "./puzzle";
import { readBoard, stepsToMole, type Board } from "./rules-check";

// The state machine of a Burrow game. It is pure: no React, no logs and no other side effects.
// "transition" is the only way to change a game. It gets a state and an event, and it gives the next state.
// When the event is not possible in the state, it gives the same state object back.
// The UI uses "useReducer" with "applyInput", so each event applies to the latest state.
// Restart is not in the machine. The page starts the puzzle again with a new "initialState".

// The mode of a select. See "## Board": two buttons select the mode, "Dig" and "Mark ×".
export const modes = ["dig", "mark"] as const;
export type Mode = (typeof modes)[number];

// A move is an event that changed the game. The board logs each move, and the status tells the last move.
export type Move =
  // A dig of a square. "steps" is the number that the square shows, or 0 when the dig found a mole.
  | { readonly type: "dig"; readonly index: number; readonly steps: number }
  // A × that the player put on a square ("isMarked": true) or removed from a square ("isMarked": false).
  | { readonly type: "mark"; readonly index: number; readonly isMarked: boolean }
  // A change of the mode.
  | { readonly type: "mode"; readonly mode: Mode };

export type GameState = {
  // The squares of the puzzle. They do not change.
  readonly board: Board;
  // The dug squares, in the order of the digs. A square is in the list one time or not at all.
  // The last item is the last dug square. See "## Board": "The last dug square has a ring."
  readonly digs: readonly number[];
  // One item for each square, row by row: "true" when the square has a ×. Only a square that is not dug has a ×.
  readonly marks: readonly boolean[];
  // The mode of a "select" event.
  readonly mode: Mode;
  // All moves, in order. A new move goes at the end, and no move changes after that.
  readonly moves: readonly Move[];
};

// "select": the player selects a square with a click, a tap, Enter or Space. It does the action of the mode.
// "mark": the player presses X on a square. It puts a × on the square or removes it, in each mode.
// "mode": the player selects "Dig" or "Mark ×".
export type GameEvent =
  | { readonly type: "select"; readonly index: number }
  | { readonly type: "mark"; readonly index: number }
  | { readonly type: "mode"; readonly mode: Mode };

// An event on one square: a "select" event or a "mark" event.
export type SquareEvent = Extract<GameEvent, { readonly index: number }>;

// What a square event does. See "## Rules" and "## Edge cases" in "rules.md".
// These results change the game:
// - "dig": the square becomes dug. A "select" event in dig mode on a square that is not dug, has no × and is not a rock.
// - "mark": the square gets a ×. A "select" event in mark mode, or a "mark" event in each mode,
//   on a square that is not dug, has no × and is not a rock.
// - "unmark": the square loses its ×. A "select" event in mark mode, or a "mark" event in each mode, on a square with a ×.
// These results do nothing and do not count. The status tells why:
// - "dug": the square is dug or it is a found mole, in each mode. The status says "This square is dug."
// - "rock": the square is a rock, in each mode. The status says "This square is a rock."
// - "marked": a "select" event in dig mode on a square with a ×. The status says "Remove the × to dig this square."
// - "ignored": the puzzle is solved, or "index" is not a square of the board. The status does not change.
//   "ignored" comes first: after the solve, each square event is "ignored".
export type Action = "dig" | "mark" | "unmark" | "dug" | "rock" | "marked" | "ignored";

// What a square shows. See "## Board" in "rules.md".
// - "notDug": a square that is not dug. "isMarked" is "true" when it has a ×. A mole that is not found shows as "notDug".
// - "dug": a dug square with no mole. "steps" is its number, 1 or more.
// - "mole": a found mole.
// - "rock": a rock.
export type SquareView =
  | { readonly kind: "notDug"; readonly isMarked: boolean }
  | { readonly kind: "dug"; readonly steps: number }
  | { readonly kind: "mole" }
  | { readonly kind: "rock" };

// The state at the start: the squares of "board", no digs, no ×, dig mode and no moves.
// It uses only "board". It does not check the size, the moles or the rocks of the level, thus a test can use a small board.
export function initialState(puzzle: BurrowPuzzle): GameState {
  const board = readBoard(puzzle.board);
  return {
    board,
    digs: [],
    marks: board.squares.map(() => false),
    mode: "dig",
    moves: [],
  };
}

// The squares of the moles, in the order of the board.
function moleSquares(board: Board): number[] {
  return board.squares.flatMap((square, index) => (square === "M" ? [index] : []));
}

// "true" when "index" is a square of the board.
function isSquareIndex(state: GameState, index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < state.board.squares.length;
}

// "true" when each mole of the board is dug. The solve is final: no event changes the game after it.
// See "## Rules": "The puzzle is solved when the player has found all moles."
// A board with no mole is solved at the start. The data check does not allow such a puzzle.
export function isSolved(state: GameState): boolean {
  return moleSquares(state.board).every((index) => state.digs.includes(index));
}

// The score: the number to keep low. For Burrow, it is the empty digs: the digs of squares with no mole.
// See "## Score". 0 is a perfect solve.
export function scoreOf(state: GameState): number {
  return state.digs.filter((index) => state.board.squares[index] !== "M").length;
}

// The found moles and all moles of the board, for "Moles: 1 of 3.".
export function molesOf(state: GameState): {
  readonly found: number;
  readonly total: number;
} {
  const moles = moleSquares(state.board);
  return {
    found: moles.filter((index) => state.digs.includes(index)).length,
    total: moles.length,
  };
}

// The last dug square, which has the ring. "null" before the first dig.
export function lastDug(state: GameState): number | null {
  return state.digs.at(-1) ?? null;
}

// What the square "index" shows. See "SquareView".
// Use it only for an index that is a square of the board.
export function viewOf(state: GameState, index: number): SquareView {
  const square = state.board.squares[index];
  if (square === "#") return { kind: "rock" };
  if (!state.digs.includes(index)) {
    return { kind: "notDug", isMarked: state.marks[index] === true };
  }
  if (square === "M") return { kind: "mole" };
  // A board with no mole is solved at the start, thus no square on it is dug, and "null" does not occur here.
  return { kind: "dug", steps: stepsToMole(state.board, index) ?? 0 };
}

// What a square event does in the state. See "Action".
// "transition" uses it, thus the UI and the machine always agree.
export function actionOf(state: GameState, event: SquareEvent): Action {
  const { index } = event;
  if (isSolved(state) || !isSquareIndex(state, index)) return "ignored";
  if (state.board.squares[index] === "#") return "rock";
  if (state.digs.includes(index)) return "dug";
  const isMarked = state.marks[index] === true;
  if (event.type === "select" && state.mode === "dig") return isMarked ? "marked" : "dig";
  return isMarked ? "unmark" : "mark";
}

// The only way to change a game:
// - A square event with the action "dig" adds the square at the end of "digs", and adds a "dig" move.
// - A square event with the action "mark" or "unmark" puts or removes the × of the square, and adds a "mark" move.
// - A "mode" event with a different mode changes "mode", and adds a "mode" move. It does not change "digs" or "marks".
// Each other event gives the same state object back, so React does not render again:
// a square event with the action "dug", "rock", "marked" or "ignored", a "mode" event with the same mode,
// and each event after the solve.
export function transition(state: GameState, event: GameEvent): GameState {
  if (event.type === "mode") {
    if (isSolved(state) || event.mode === state.mode) return state;
    return {
      ...state,
      mode: event.mode,
      moves: [...state.moves, { type: "mode", mode: event.mode }],
    };
  }
  const { index } = event;
  const action = actionOf(state, event);
  if (action === "dig") {
    const steps = stepsToMole(state.board, index) ?? 0;
    return {
      ...state,
      digs: [...state.digs, index],
      moves: [...state.moves, { type: "dig", index, steps }],
    };
  }
  if (action === "mark" || action === "unmark") {
    const isMarked = action === "mark";
    return {
      ...state,
      marks: state.marks.with(index, isMarked),
      moves: [...state.moves, { type: "mark", index, isMarked }],
    };
  }
  return state;
}

// The result of a square event that does nothing, for the status text. See "Action".
export type Notice = "dug" | "rock" | "marked";

// The state of the board: the game of the machine, and the notice that only the status needs.
export type Play = {
  readonly game: GameState;
  // The action of the last square event when it was "dug", "rock" or "marked". The status then tells why
  // nothing changed. It is "null" at the start and after each event that changed the game.
  readonly notice: Notice | null;
};

// The play at the start: "initialState" of the puzzle and no notice.
export function startPlay(puzzle: BurrowPuzzle): Play {
  return { game: initialState(puzzle), notice: null };
}

// "true" for an action that does nothing, but that the status tells.
function isNotice(action: Action): action is Notice {
  return action === "dug" || action === "rock" || action === "marked";
}

// The reducer of the board. "transition" applies the rules. This function adds the notice:
// - An event that changes the game gives the new game and "notice": null.
// - A square event with the action "dug", "rock" or "marked" keeps that action in "notice". The game does not change.
//   When "notice" already has that action, it gives the same object back.
// - Each other event gives the same object back: a square event with the action "ignored",
//   and a "mode" event that does not change the game.
export function applyInput(current: Play, event: GameEvent): Play {
  const game = transition(current.game, event);
  if (game !== current.game) return { game, notice: null };
  if (event.type === "mode") return current;
  const action = actionOf(current.game, event);
  if (!isNotice(action) || current.notice === action) return current;
  return { ...current, notice: action };
}
