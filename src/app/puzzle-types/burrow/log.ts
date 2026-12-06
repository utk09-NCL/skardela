import type { Log } from "../../../shared/logger";
import type { PlayMeta } from "../../../shared/state/playSession";
import type { Move } from "./machine";

// The move log of the Burrow board. The start and the solve are in "src/shared/usePuzzleTracking.ts".

// The log for each move. "useGame" calls it once for each move, in order.
// A select that does nothing is not a move, thus it has no log.
export function createMoveLog(log: Log, meta: PlayMeta): (move: Move) => void {
  return (move) => {
    switch (move.type) {
      case "dig":
        log.debug("Square dug", { ...meta, index: move.index, steps: move.steps });
        break;
      case "mark":
        log.debug("Mark changed", { ...meta, index: move.index, isMarked: move.isMarked });
        break;
      case "mode":
        log.info("Mode changed", { ...meta, mode: move.mode });
        break;
    }
  };
}
