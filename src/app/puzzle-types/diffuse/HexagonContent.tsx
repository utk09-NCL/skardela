import shared from "../../../shared/Board.module.css";
import { text } from "../../../text/en";
import styles from "./Board.module.css";
import { Drop } from "./Drop";
import type { Game } from "./useGame";

const words = text.diffuse;

type View = ReturnType<Game["viewOf"]>;

// What a hexagon shows. It is only decoration. The name of the hexagon tells the same for a screen reader.
// - A drop: see "Drop". The late drop also shows "+1".
// - A mark: the outline of its symbol in the middle. After a spread, ✓ or ✗ is under it.
// - A colour: its symbol. In a marked hexagon, the symbol is above the mark, so the two do not cover each other.
export function HexagonContent({ game, view }: { game: Game; view: View }) {
  const { drop, mark, colour, result } = view;
  if (drop !== null) {
    return (
      <>
        <span className={styles.drop} aria-hidden="true">
          <Drop game={game} drop={drop} />
        </span>
        {drop === game.late && (
          <span className={styles.badge} aria-hidden="true">
            {words.symbols.late}
          </span>
        )}
      </>
    );
  }
  return (
    <>
      {colour !== null && (
        <span className={styles.colour} data-small={mark !== null} aria-hidden="true">
          <span className={shared.colourSymbol} data-colour={colour} />
        </span>
      )}
      {mark !== null && (
        <span className={styles.mark} aria-hidden="true">
          <span className={shared.mark} data-colour={mark} />
        </span>
      )}
      {result !== null && (
        <span className={styles.badge} aria-hidden="true">
          {result ? words.symbols.match : words.symbols.noMatch}
        </span>
      )}
    </>
  );
}
