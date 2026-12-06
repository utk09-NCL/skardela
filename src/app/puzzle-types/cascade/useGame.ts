import { useReducer } from "react";
import { useReducedMotion } from "../../../shared/useReducedMotion";
import { usePuzzleTracking } from "../../../shared/usePuzzleTracking";
import { createMoveLog } from "./log";
import {
  actionOf,
  applyInput,
  binsOf,
  currentBall,
  isSolved,
  pathLine,
  scoreOf,
  sidesOf,
  startPlay,
} from "./machine";
import type { CascadePuzzle } from "./puzzle";

export type Game = ReturnType<typeof useGame>;

// This hook connects the state machine in "machine.ts" to React. It has no game rules of its own.
// All changes go through one reducer, thus each event applies to the latest state, also with fast clicks.
// The machine ignores an event that is not possible, so the UI can send each event.
export function useGame(puzzle: CascadePuzzle) {
  const [play, dispatch] = useReducer(applyInput, puzzle, startPlay);
  // With "reduce motion" on or unknown, the ball lands at once, with no fall. See "## Motion" in "rules.md".
  const instant = useReducedMotion();
  const { game } = play;
  usePuzzleTracking(puzzle, {
    isSolved: isSolved(game),
    score: scoreOf(game),
    details: { rows: game.board.rows },
    moves: game.moves,
    logMove: createMoveLog,
  });

  return {
    rows: game.board.rows,
    locks: game.board.locks,
    // The bin of each ball, from ball 0.
    targets: game.board.targets,
    // The sides of the switches before a fall. The board shows the flips of the ball that falls. See "Triangle.tsx".
    sides: sidesOf(game),
    bins: binsOf(game),
    falling: game.falling,
    path: pathLine(game),
    // The ball of "Ball: 1 of 2.", from 0.
    ball: currentBall(game),
    score: scoreOf(game),
    isSolved: isSolved(game),
    lastMove: game.moves.at(-1) ?? null,
    notice: play.notice,
    // "true" when a ball lands at once, with no fall.
    instant,
    // "true" when a select of the switch "index" turns it.
    canTurn: (index: number) => actionOf(game, { type: "turn", index }) === "change",
    canDrop: actionOf(game, { type: "drop" }) === "change",
    canReset: actionOf(game, { type: "reset" }) === "change",
    turn: (index: number) => {
      dispatch({ type: "turn", index });
    },
    drop: () => {
      dispatch({ type: "drop", instant });
    },
    reset: () => {
      dispatch({ type: "reset" });
    },
    // The end of the fall animation.
    land: () => {
      dispatch({ type: "land" });
    },
  };
}
