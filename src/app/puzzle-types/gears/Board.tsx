import shared from "../../../shared/Board.module.css";
import { SolveBurst } from "../../../shared/SolveBurst";
import { StatusRow } from "../../../shared/StatusRow";
import styles from "./Board.module.css";
import { Controls } from "./Controls";
import { useTurnStop } from "./motion";
import type { GearsPuzzle } from "./puzzle";
import { Pegboard } from "./Pegboard";
import { countsOf, statusText } from "./status";
import { useGame } from "./useGame";

// The board shows the gears and the pegs, the status line with the correct marks and the wrong turns,
// the keys of the gears, and the buttons "Undo" and "Turn handle".
// The game is in one state machine. See "machine.ts": "transition" for the rules, and "applyInput" for a turn
// that shows its result at once and for the status of an event that does nothing.
// "useTurnStop" stops a turn after 2 seconds.
// The puzzle is solved when each mark is correct after a turn.
export function Board({ puzzle }: { puzzle: GearsPuzzle }) {
  const game = useGame(puzzle);
  useTurnStop(game.isTurning, game.isInstant, game.stop);
  const move = game.lastMove;
  const isWrong = game.notice === null && move?.type === "turn" && !move.isRight;

  // rules.md: "After the solve, the board shows the solve burst, as each other board does.
  // When "reduce motion" is on, the board shows no burst." The CSS of "SolveBurst" hides it for "reduce motion".
  return (
    <div className={shared.game}>
      <div className={shared.stage}>
        <Pegboard game={game} />
        {/* The burst is not in the board, because the board has "container-type". */}
        {game.isSolved && <SolveBurst />}
      </div>

      <StatusRow metrics={countsOf(game)}>
        {/* The status is a live region. A screen reader tells each change of a gear, each result and each notice.
            The red text after a wrong turn is not the only signal. The status text tells it too. */}
        <output
          className={`${shared.status} ${styles.status}`}
          data-solved={game.isSolved}
          data-wrong={isWrong}
        >
          {statusText(game)}
        </output>
      </StatusRow>

      <Controls game={game} />
    </div>
  );
}
