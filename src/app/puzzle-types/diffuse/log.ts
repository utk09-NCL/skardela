import type { Log } from "../../../shared/logger";
import type { PlayMeta } from "../../../shared/state/playSession";
import type { Move } from "./machine";

// The move log of the Diffuse board. The start and the solve are in "src/shared/usePuzzleTracking.ts".

// The log for each move. "useGame" calls it once for each move, in order.
// A select and an event that does nothing are not moves, thus they have no log. A spread logs when it stops.
export function createMoveLog(log: Log, meta: PlayMeta): (move: Move) => void {
  return (move) => {
    switch (move.type) {
      case "drop":
        log.debug("Drop changed", { ...meta, drop: move.drop, from: move.from, to: move.to });
        break;
      case "undo":
        log.debug("Change undone", { ...meta, drop: move.drop, from: move.from, to: move.to });
        break;
      case "spread":
        log.info("Spread stopped", {
          ...meta,
          turn: move.turn,
          matches: move.matches,
          isRight: move.isRight,
        });
        break;
    }
  };
}
