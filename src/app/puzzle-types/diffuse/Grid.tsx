import { useId, type KeyboardEvent } from "react";
import { gridStyle } from "../../../shared/grid";
import { useFocusWhen } from "../../../shared/useFocusWhen";
import { useTabStop } from "../../../shared/useTabStop";
import { text } from "../../../text/en";
import styles from "./Board.module.css";
import { HexagonContent } from "./HexagonContent";
import { dropOfKey } from "./keys";
import { hexagonName } from "./status";
import type { Game } from "./useGame";

const words = text.diffuse;

// The keyboard and the selection of the board, as a grid: one hexagon has the Tab stop, and the arrow keys move
// the focus. The hexagon with the focus is the selected hexagon. See "## Controls" in "rules.md".
// The number keys put a drop on the hexagon with the focus.
function useBoardKeys(game: Game) {
  const tabStop = useTabStop(game.size);
  return {
    tabStop: tabStop.tabStop,
    // Some browsers do not give the focus to a button after a click. Thus a click calls this function too,
    // and the Tab stop follows the selection.
    select: (index: number) => {
      tabStop.focus(index);
      game.select(index);
    },
    onKeyDown: (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
      if (tabStop.arrowKey(index, event)) return;
      // A held number key acts one time. If not, it puts the drop on and takes it off again and again.
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const drop = dropOfKey(event.key, game.drops);
      if (drop === undefined) return;
      event.preventDefault();
      game.drop(drop);
    },
  };
}

type HexagonProps = {
  game: Game;
  index: number;
  keys: ReturnType<typeof useBoardKeys>;
};

// Each hexagon is a button in a grid cell. The player can always select each hexagon, also a wall, a marked hexagon,
// and each hexagon during a spread and after the solve. Thus no hexagon has "aria-disabled".
function HexagonButton({ game, index, keys }: HexagonProps) {
  const isTabStop = keys.tabStop === index;
  const ref = useFocusWhen(isTabStop);
  const isSelected = game.selected === index;
  const view = game.viewOf(index);
  const isLate = view.drop !== null && view.drop === game.late;
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a table with a CSS grid loses its table role in some browsers.
    <div role="gridcell" className={styles.cell} data-selected={isSelected}>
      <button
        ref={ref}
        type="button"
        tabIndex={isTabStop ? 0 : -1}
        className={styles.hexagon}
        // These names must be the same as the selectors in "Board.module.css".
        data-colour={view.colour ?? "none"}
        data-wall={view.isWall}
        data-late={isLate}
        aria-label={hexagonName(game, index)}
        aria-pressed={isSelected}
        onClick={() => {
          keys.select(index);
        }}
        onFocus={() => {
          keys.select(index);
        }}
        onKeyDown={(event) => {
          keys.onKeyDown(index, event);
        }}
      >
        <HexagonContent game={game} view={view} />
      </button>
    </div>
  );
}

// The board is a grid with rows, so a screen reader can tell the row and the number of each hexagon.
// The CSS moves rows 2, 4 and 6 half a hexagon to the right. The help text tells the keys.
export function Grid({ game }: { game: Game }) {
  const { size } = game;
  const keys = useBoardKeys(game);
  const helpId = useId();
  const all = Array.from({ length: size }, (_, position) => position);
  return (
    <>
      <div
        role="grid"
        aria-label={words.boardLabel(size)}
        aria-describedby={helpId}
        className={styles.board}
        style={gridStyle(size)}
      >
        {all.map((row) => (
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a table with a CSS grid loses its table role in some browsers.
          <div key={row} role="row" className={styles.row}>
            {all.map((column) => (
              <HexagonButton key={column} game={game} index={row * size + column} keys={keys} />
            ))}
          </div>
        ))}
      </div>
      <p id={helpId} className="visually-hidden">
        {words.boardHelp}
      </p>
    </>
  );
}
