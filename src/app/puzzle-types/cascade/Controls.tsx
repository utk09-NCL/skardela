import shared from "../../../shared/Board.module.css";
import { text } from "../../../text/en";
import styles from "./Board.module.css";
import type { Game } from "./useGame";

const words = text.cascade;

// The two buttons under the board: "Drop ball" and "Reset switches".
// When a button does nothing, it has "aria-disabled", not "disabled". So it keeps its place in the Tab order,
// and the keyboard focus stays on it during a fall. The machine ignores a select that does nothing.
export function Controls({ game }: { game: Game }) {
  return (
    <div className={shared.actions}>
      <button
        type="button"
        className={`${shared.button} ${shared.primary} ${styles.action}`}
        aria-disabled={!game.canDrop}
        onClick={game.drop}
      >
        {words.drop}
      </button>
      <button
        type="button"
        className={`${shared.button} ${shared.boxed} ${styles.action}`}
        aria-disabled={!game.canReset}
        onClick={game.reset}
      >
        {words.reset}
      </button>
    </div>
  );
}
