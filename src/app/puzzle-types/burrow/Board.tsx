import shared from "../../../shared/Board.module.css";
import { SolveBurst } from "../../../shared/SolveBurst";
import { StatusRow } from "../../../shared/StatusRow";
import { Controls } from "./Controls";
import { Grid } from "./Grid";
import type { BurrowPuzzle } from "./puzzle";
import { countsOf, statusText } from "./status";
import { useGame } from "./useGame";

// The board shows the grid of squares, the status line with the found moles and the empty digs,
// and the two mode buttons.
// The game is in one state machine. See "machine.ts": "transition" for the rules, and "applyInput" for the status
// of a select that does nothing. The puzzle is solved when the player has found all moles.
export function Board({ puzzle }: { puzzle: BurrowPuzzle }) {
  const game = useGame(puzzle);

  // rules.md: "After the solve, the board shows the solve burst, as each other board does.
  // When "reduce motion" is on, the board shows no burst." The CSS of "SolveBurst" hides it for "reduce motion".
  return (
    <div className={shared.game}>
      <div className={shared.stage}>
        <Grid game={game} />
        {/* The burst is not in the grid, because the grid has "container-type". */}
        {game.isSolved && <SolveBurst />}
      </div>

      <StatusRow metrics={countsOf(game)}>
        {/* The status is a live region. A screen reader tells each dig, each mark and each change of mode. */}
        <output className={shared.status} data-solved={game.isSolved}>
          {statusText(game)}
        </output>
      </StatusRow>

      <Controls game={game} />
    </div>
  );
}
