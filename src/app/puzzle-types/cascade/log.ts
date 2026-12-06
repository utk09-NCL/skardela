import type { Log } from "../../../shared/logger";
import type { PlayMeta } from "../../../shared/state/playSession";
import type { Move } from "./machine";

// The move log of the Cascade board. The start and the solve are in "src/shared/usePuzzleTracking.ts".

// The log for each move. "useGame" calls it once for each move, in order.
// A select that does nothing is not a move, thus it has no log. A drop logs when the ball lands.
export function createMoveLog(log: Log, meta: PlayMeta): (move: Move) => void {
  return (move) => {
    switch (move.type) {
      case "turn":
        log.debug("Switch turned", { ...meta, index: move.index, side: move.side });
        break;
      case "reset":
        log.debug("Switches reset", meta);
        break;
      case "drop":
        log.info("Ball landed", {
          ...meta,
          ball: move.ball,
          bin: move.drop.bin,
          isRight: move.isRight,
        });
        break;
    }
  };
}
