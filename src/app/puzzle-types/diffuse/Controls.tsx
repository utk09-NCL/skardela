import shared from "../../../shared/Board.module.css";
import { text } from "../../../text/en";
import styles from "./Board.module.css";
import { Drop } from "./Drop";
import type { DropId } from "./puzzle";
import { keyName, keyText } from "./status";
import type { Game } from "./useGame";

const words = text.diffuse;

// The key of a drop: the drawing of the drop, its name, and "+1" for the late drop.
function DropKey({ game, drop }: { game: Game; drop: DropId }) {
  return (
    <button
      type="button"
      className={`${shared.button} ${shared.boxed} ${styles.key}`}
      aria-label={keyName(game, drop)}
      aria-disabled={!game.canDrop(drop)}
      onClick={() => {
        game.drop(drop);
      }}
    >
      <span className={styles.keyDrop}>
        <Drop game={game} drop={drop} />
      </span>
      {keyText(game, drop)}
      {game.late === drop && <span className={styles.late}>{words.symbols.late}</span>}
    </button>
  );
}

// The controls under the board: the key of each drop, "Undo" and "Spread".
// When a button does nothing, it has "aria-disabled", not "disabled". So it keeps its place in the Tab order,
// and the keyboard focus stays on it during a spread. A select of it shows why nothing changes.
// See "Notice" in "machine.ts".
export function Controls({ game }: { game: Game }) {
  return (
    <div className={shared.actions}>
      <fieldset className={styles.keys}>
        <legend className="visually-hidden">{words.keysLabel}</legend>
        {game.drops.map((drop) => (
          <DropKey key={drop} game={game} drop={drop} />
        ))}
      </fieldset>
      <button
        type="button"
        className={`${shared.button} ${shared.boxed} ${styles.action}`}
        aria-disabled={!game.canUndo}
        onClick={game.undo}
      >
        {words.undo}
      </button>
      <button
        type="button"
        className={`${shared.button} ${shared.primary} ${styles.action}`}
        aria-disabled={!game.canSpread}
        onClick={game.spread}
      >
        {words.spread}
      </button>
    </div>
  );
}
