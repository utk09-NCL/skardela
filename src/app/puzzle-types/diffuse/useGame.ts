import { useReducer } from "react";
import { useReducedMotion } from "../../../shared/useReducedMotion";
import { usePuzzleTracking } from "../../../shared/usePuzzleTracking";
import { createMoveLog } from "./log";
import {
  actionOf,
  applyInput,
  coloursOf,
  dropAt,
  isSolved,
  resultsOf,
  scoreOf,
  startPlay,
  turnOf,
  type DiffuseInput,
  type GameState,
} from "./machine";
import type { DiffusePuzzle, DropId } from "./puzzle";

export type Game = ReturnType<typeof useGame>;

// What each hexagon shows. "result" tells if the hexagon of a mark has the colour of the mark after a spread.
function viewsOf(game: GameState) {
  const { walls, marks } = game.board;
  const colours = coloursOf(game);
  const results = resultsOf(game);
  return (index: number) => ({
    isWall: walls[index] === true,
    mark: marks[index] ?? null,
    drop: dropAt(game, index),
    colour: colours[index] ?? null,
    result: results[index] ?? null,
  });
}

// The inputs of the player and of the spread. "instant" is "true" when the last turn of a spread shows at once.
function inputsOf(dispatch: (input: DiffuseInput) => void, instant: boolean) {
  return {
    select: (index: number) => {
      dispatch({ type: "select", index });
    },
    // The key of a drop: the drop goes on the selected hexagon, or comes off it.
    drop: (drop: DropId) => {
      dispatch({ type: "drop", drop });
    },
    undo: () => {
      dispatch({ type: "undo" });
    },
    spread: () => {
      dispatch({ type: "spread", instant });
    },
    // The next turn of the spread shows. See "motion.ts".
    next: () => {
      dispatch({ type: "next" });
    },
  };
}

// This hook connects the state machine in "machine.ts" to React. It has no game rules of its own.
// All changes go through one reducer, thus each event applies to the latest state, also with fast clicks.
// The machine ignores an event that is not possible, so the UI can send each event.
export function useGame(puzzle: DiffusePuzzle) {
  const [play, dispatch] = useReducer(applyInput, puzzle, startPlay);
  // With "reduce motion" on or unknown, the last turn shows at once. See "## Motion" in "rules.md".
  const isInstant = useReducedMotion();
  const { game } = play;
  const { board, spread } = game;
  usePuzzleTracking(puzzle, {
    isSolved: isSolved(game),
    score: scoreOf(game),
    details: { size: board.size },
    moves: game.moves,
    logMove: createMoveLog,
  });

  return {
    size: board.size,
    drops: board.drops,
    late: board.late,
    markCount: board.marks.filter((mark) => mark !== null).length,
    selected: game.selected,
    turn: turnOf(game),
    // The turns of the spread that the board does not show yet. It is 0 when no spread runs. See "motion.ts".
    turnsLeft: spread === null ? 0 : spread.turns.length - 1 - spread.turn,
    score: scoreOf(game),
    isSolved: isSolved(game),
    lastMove: game.moves.at(-1) ?? null,
    notice: play.notice,
    isInstant,
    viewOf: viewsOf(game),
    canDrop: (drop: DropId) => actionOf(game, { type: "drop", drop }) === "change",
    canUndo: actionOf(game, { type: "undo" }) === "change",
    canSpread: actionOf(game, { type: "spread" }) === "change",
    ...inputsOf(dispatch, isInstant),
  };
}
