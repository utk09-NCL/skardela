import shared from "../../../shared/Board.module.css";
import { SolveBurst } from "../../../shared/SolveBurst";
import { StatusRow } from "../../../shared/StatusRow";
import styles from "./Board.module.css";
import { Controls } from "./Controls";
import type { CascadePuzzle } from "./puzzle";
import { countsOf, statusText } from "./status";
import { Triangle } from "./Triangle";
import { useGame } from "./useGame";

// The board shows the triangle of switches with the bins, the status line with the ball and the wrong runs,
// and the buttons "Drop ball" and "Reset switches".
// The game is in one state machine. See "machine.ts": "transition" for the rules, and "applyInput" for a drop
// that lands at once and for the status of a select that does nothing. The fall animation is in "motion.ts".
// The puzzle is solved when each ball lands in its bin in one run.
export function Board({ puzzle }: { puzzle: CascadePuzzle }) {
  const game = useGame(puzzle);
  const move = game.lastMove;
  const isWrong = game.notice === null && move?.type === "drop" && !move.isRight;

  // rules.md: "After the solve, the board shows the solve burst, as each other board does.
  // When "reduce motion" is on, the board shows no burst." The CSS of "SolveBurst" hides it for "reduce motion".
  return (
    <div className={shared.game}>
      <div className={shared.stage}>
        <Triangle game={game} />
        {/* The burst is not in the board, because the board has "container-type". */}
        {game.isSolved && <SolveBurst />}
      </div>

      <StatusRow metrics={countsOf(game)}>
        {/* The status is a live region. A screen reader tells each turn, each landed ball and each notice.
            The red text after a wrong run is not the only signal. The status text tells it too. */}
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
