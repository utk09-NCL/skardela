import shared from "../../../shared/Board.module.css";
import { SolveBurst } from "../../../shared/SolveBurst";
import { StatusRow } from "../../../shared/StatusRow";
import styles from "./Board.module.css";
import { Controls } from "./Controls";
import { Grid } from "./Grid";
import { useTurns } from "./motion";
import type { DiffusePuzzle } from "./puzzle";
import { countsOf, statusText } from "./status";
import { useGame } from "./useGame";

// The board shows the hexagons, the status line with the turn and the wrong spreads, the keys of the drops,
// and the buttons "Undo" and "Spread".
// The game is in one state machine. See "machine.ts": "transition" for the rules, and "applyInput" for a spread
// that shows its last turn at once and for the status of an event that does nothing.
// "useTurns" shows the next turn of a spread each 300 ms.
// The puzzle is solved when each marked hexagon has the colour of its mark after a spread.
export function Board({ puzzle }: { puzzle: DiffusePuzzle }) {
  const game = useGame(puzzle);
  useTurns(game.turnsLeft, game.isInstant, game.next);
  const move = game.lastMove;
  const isWrong = game.notice === null && move?.type === "spread" && !move.isRight;

  // rules.md: "After the solve, the board shows the solve burst, as each other board does.
  // When "reduce motion" is on, the board shows no burst." The CSS of "SolveBurst" hides it for "reduce motion".
  return (
    <div className={shared.game}>
      <div className={shared.stage}>
        <Grid game={game} />
        {/* The burst is not in the board, because the board has "container-type". */}
        {game.isSolved && <SolveBurst />}
      </div>

      <StatusRow metrics={countsOf(game)}>
        {/* The status is a live region. A screen reader tells each change of a drop, each result and each notice.
            The red text after a wrong spread is not the only signal. The status text tells it too. */}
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
