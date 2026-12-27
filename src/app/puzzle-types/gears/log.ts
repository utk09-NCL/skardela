import type { Log } from "../../../shared/logger";
import type { PlayMeta } from "../../../shared/state/playSession";
import type { Move } from "./machine";

// The move log of the Gears board. The start and the solve are in "src/shared/usePuzzleTracking.ts".

// The log for each move. "useGame" calls it once for each move, in order.
// A select and an event that does nothing are not moves, thus they have no log. A turn logs when it stops.
export function createMoveLog(log: Log, meta: PlayMeta): (move: Move) => void {
  return (move) => {
    switch (move.type) {
      case "gear":
        log.debug("Gear changed", { ...meta, peg: move.peg, from: move.from, to: move.to });
        break;
      case "undo":
        log.debug("Change undone", { ...meta, peg: move.peg, from: move.from, to: move.to });
        break;
      case "turn":
        log.info("Turn stopped", {
          ...meta,
          isLocked: move.isLocked,
          correct: move.correct,
          isRight: move.isRight,
        });
        break;
    }
  };
}
