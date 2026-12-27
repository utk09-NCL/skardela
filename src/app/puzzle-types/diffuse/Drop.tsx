import shared from "../../../shared/Board.module.css";
import styles from "./Board.module.css";
import type { DropId } from "./puzzle";
import { colourOf } from "./rules-check";
import { dropNumber } from "./status";
import type { Game } from "./useGame";

// The drawing of a drop, on the board and on its key: the symbol of its colour with a thick ring.
// On hard, a red drop also shows its number, because the two red drops have the same colour and the same symbol.
// It is only decoration. The name of the hexagon and the name of the key tell the same for a screen reader.
export function Drop({ game, drop }: { game: Game; drop: DropId }) {
  const number = dropNumber(game, drop);
  return (
    <span className={shared.drop} data-colour={colourOf(drop)}>
      {number !== null && <span className={styles.number}>{number}</span>}
    </span>
  );
}
