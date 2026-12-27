import shared from "../../../shared/Board.module.css";
import { text } from "../../../text/en";
import styles from "./Board.module.css";
import { GearDrawing } from "./GearDrawing";
import type { Game } from "./useGame";

const words = text.gears;

// The key of a gear: a small drawing of the gear, its teeth, and the number of gears of that size in the tray.
function GearKey({ game, gear }: { game: Game; gear: Game["keys"][number] }) {
  const { teeth, count } = gear;
  return (
    <button
      type="button"
      className={`${shared.button} ${shared.boxed} ${styles.key}`}
      aria-label={words.keyName(teeth, count)}
      aria-disabled={!game.canChange(teeth)}
      onClick={() => {
        game.change(teeth);
      }}
    >
      <span className={styles.keyGear}>
        <GearDrawing teeth={teeth} type="peg" />
      </span>
      {teeth}
      <span className={styles.count}>{words.keyCount(count)}</span>
    </button>
  );
}

// The controls under the board: the key of each size of gear, "Undo" and "Turn handle".
// When a button does nothing, it has "aria-disabled", not "disabled". So it keeps its place in the Tab order,
// and the keyboard focus stays on it during a turn. A select of it shows why nothing changes.
// See "Notice" in "machine.ts".
export function Controls({ game }: { game: Game }) {
  return (
    <div className={shared.actions}>
      <fieldset className={styles.keys}>
        <legend className="visually-hidden">{words.keysLabel}</legend>
        {game.keys.map((gear) => (
          <GearKey key={gear.teeth} game={game} gear={gear} />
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
        aria-disabled={!game.canTurn}
        onClick={game.turnHandle}
      >
        {words.turn}
      </button>
    </div>
  );
}
