import { useReducer } from "react";
import { useReducedMotion } from "../../../shared/useReducedMotion";
import { usePuzzleTracking } from "../../../shared/usePuzzleTracking";
import { createMoveLog } from "./log";
import {
  actionOf,
  applyInput,
  correctCountOf,
  isSolved,
  marksOf,
  phaseOf,
  placementOf,
  resultsOf,
  scoreOf,
  startPlay,
  type GearsInput,
} from "./machine";
import { levelRules, type GearsPuzzle, type Teeth } from "./puzzle";
import { itemsOf, trayNow, traySizes, type Item } from "./rules-check";

export type Game = ReturnType<typeof useGame>;

// The inputs of the player and of the turn. "instant" is "true" when the result of a turn shows at once.
function inputsOf(dispatch: (input: GearsInput) => void, instant: boolean) {
  return {
    select: (item: Item) => {
      dispatch({ type: "select", item });
    },
    // The key of a gear: the gear goes on the selected peg, replaces the gear on it, or comes off it.
    change: (teeth: Teeth) => {
      dispatch({ type: "gear", teeth });
    },
    undo: () => {
      dispatch({ type: "undo" });
    },
    turnHandle: () => {
      dispatch({ type: "turn", instant });
    },
    // The handle gear completed its full turn. See "motion.ts".
    stop: () => {
      dispatch({ type: "stop" });
    },
  };
}

// This hook connects the state machine in "machine.ts" to React. It has no game rules of its own.
// All changes go through one reducer, thus each event applies to the latest state, also with fast clicks.
// The machine ignores an event that is not possible, so the UI can send each event.
export function useGame(puzzle: GearsPuzzle) {
  const [play, dispatch] = useReducer(applyInput, puzzle, startPlay);
  // With "reduce motion" on or unknown, the result shows at once. See "## Motion" in "rules.md".
  const isInstant = useReducedMotion();
  const { game } = play;
  const { board } = game;
  const placement = placementOf(game);
  const tray = trayNow(board, placement);
  usePuzzleTracking(puzzle, {
    isSolved: isSolved(game),
    score: scoreOf(game),
    details: { pegs: board.pegs.length },
    moves: game.moves,
    logMove: createMoveLog,
  });

  return {
    board,
    // The width and the height of the board, in units.
    size: levelRules[puzzle.difficulty].size,
    items: itemsOf(board),
    placement,
    // The gear keys: the teeth, and the number of gears of that size in the tray.
    keys: traySizes(board).map((teeth) => ({
      teeth,
      count: tray.filter((other) => other === teeth).length,
    })),
    selected: game.selected,
    // The directions of the gears that turn or that turned, or "null" when the marks are at their start.
    turn: game.turn?.result ?? null,
    isTurning: phaseOf(game) === "turning",
    marks: marksOf(game),
    results: resultsOf(game),
    correct: correctCountOf(game),
    score: scoreOf(game),
    isSolved: isSolved(game),
    lastMove: game.moves.at(-1) ?? null,
    notice: play.notice,
    isInstant,
    canChange: (teeth: Teeth) => actionOf(game, { type: "gear", teeth }) === "change",
    canUndo: actionOf(game, { type: "undo" }) === "change",
    canTurn: actionOf(game, { type: "turn" }) === "change",
    ...inputsOf(dispatch, isInstant),
  };
}
