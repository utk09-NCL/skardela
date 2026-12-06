import { useReducer } from "react";
import { usePuzzleTracking } from "../../../shared/usePuzzleTracking";
import { createMoveLog } from "./log";
import {
  actionOf,
  applyInput,
  isSolved,
  lastDug,
  molesOf,
  scoreOf,
  startPlay,
  viewOf,
  type Mode,
} from "./machine";
import type { BurrowPuzzle } from "./puzzle";

export type Game = ReturnType<typeof useGame>;

// This hook connects the state machine in "machine.ts" to React. It has no game rules of its own.
// All changes go through one reducer, thus each event applies to the latest state, also with fast clicks.
// The machine ignores an event that is not possible, so the UI can send each event.
export function useGame(puzzle: BurrowPuzzle) {
  const [play, dispatch] = useReducer(applyInput, puzzle, startPlay);
  const { game } = play;
  usePuzzleTracking(puzzle, {
    isSolved: isSolved(game),
    score: scoreOf(game),
    details: { size: game.board.size },
    moves: game.moves,
    logMove: createMoveLog,
  });

  return {
    size: game.board.size,
    mode: game.mode,
    notice: play.notice,
    lastMove: game.moves.at(-1) ?? null,
    lastDug: lastDug(game),
    moles: molesOf(game),
    score: scoreOf(game),
    isSolved: isSolved(game),
    viewOf: (index: number) => viewOf(game, index),
    // "true" when the square can still change: a × can go on it or come off it.
    // A dug square, a found mole, a rock and each square after the solve cannot change.
    canChange: (index: number) => {
      const action = actionOf(game, { type: "mark", index });
      return action === "mark" || action === "unmark";
    },
    // A click, a tap, Enter or Space on a square: the action of the mode.
    select: (index: number) => {
      dispatch({ type: "select", index });
    },
    // The X key on a square: it puts a × on the square or removes it, in each mode.
    mark: (index: number) => {
      dispatch({ type: "mark", index });
    },
    setMode: (mode: Mode) => {
      dispatch({ type: "mode", mode });
    },
  };
}
