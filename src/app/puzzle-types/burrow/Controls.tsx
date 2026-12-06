import shared from "../../../shared/Board.module.css";
import { text } from "../../../text/en";
import styles from "./Board.module.css";
import { modes } from "./machine";
import type { Game } from "./useGame";

const words = text.burrow;

// The two mode buttons under the board: "Dig" and "Mark ×". "aria-pressed" tells which mode is selected.
// The selected button has a fill and a thick edge, so colour is not the only signal. See "Board.module.css".
// After the solve, the buttons have "aria-disabled", so a screen reader can still read them.
export function Controls({ game }: { game: Game }) {
  return (
    <fieldset className={styles.modes}>
      <legend className="visually-hidden">{words.modeLabel}</legend>
      {modes.map((mode) => (
        <button
          key={mode}
          type="button"
          className={`${shared.button} ${shared.boxed} ${styles.mode}`}
          aria-pressed={game.mode === mode}
          aria-disabled={game.isSolved}
          onClick={() => {
            game.setMode(mode);
          }}
        >
          {words.modes[mode]}
        </button>
      ))}
    </fieldset>
  );
}
