import { useId, type KeyboardEvent } from "react";
import { gridStyle } from "../../../shared/grid";
import shared from "../../../shared/Board.module.css";
import { useFocusWhen } from "../../../shared/useFocusWhen";
import { useTabStop } from "../../../shared/useTabStop";
import { text } from "../../../text/en";
import styles from "./Board.module.css";
import { isMarkKey } from "./keys";
import { squareLabel } from "./status";
import type { Game } from "./useGame";

const words = text.burrow;

// The keyboard of the board, as a grid: one square has the Tab stop, and the arrow keys move the focus.
// X puts a × on the square with the focus, or removes it, in each mode. See "## Controls" in "rules.md".
// Enter and Space click the square button, thus they do the action of the mode.
function useBoardKeys(game: Game) {
  const tabStop = useTabStop(game.size);
  const onKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    if (tabStop.arrowKey(index, event)) return;
    if (event.ctrlKey || event.metaKey || event.altKey || !isMarkKey(event.key)) return;
    event.preventDefault();
    game.mark(index);
  };
  return { tabStop, onKeyDown };
}

// What a square shows. Each kind of square has its own look, so colour is not the only signal:
// a × on a marked square, the number on a dug square, the face of a mole and the shape of a rock.
// It is only decoration. The name of the square tells the same for a screen reader.
function SquareContent({ view }: { view: ReturnType<Game["viewOf"]> }) {
  switch (view.kind) {
    case "notDug":
      return view.isMarked ? <span aria-hidden="true">{words.symbols.mark}</span> : null;
    case "dug":
      return <span aria-hidden="true">{view.steps}</span>;
    case "mole":
      return <span className={shared.mole} aria-hidden="true" />;
    case "rock":
      return <span className={styles.rock} aria-hidden="true" />;
  }
}

type SquareProps = {
  game: Game;
  index: number;
  keys: ReturnType<typeof useBoardKeys>;
};

// Each square is a button in a grid cell. The focus can go to each square, also to a dug square and a rock.
// A square that cannot change has "aria-disabled", so a screen reader can still read it.
// A select on it shows why nothing changes. See "Notice" in "machine.ts".
function SquareButton({ game, index, keys }: SquareProps) {
  const isTabStop = keys.tabStop.tabStop === index;
  const ref = useFocusWhen(isTabStop);
  const view = game.viewOf(index);
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a table with a CSS grid loses its table role in some browsers.
    <div role="gridcell" className={shared.cell}>
      <button
        ref={ref}
        type="button"
        tabIndex={isTabStop ? 0 : -1}
        className={`${shared.square} ${styles.square}`}
        // These names must be the same as the selectors in "Board.module.css".
        data-view={view.kind}
        data-marked={view.kind === "notDug" && view.isMarked}
        data-last={game.lastDug === index}
        aria-label={squareLabel(game, index)}
        aria-disabled={!game.canChange(index)}
        onClick={() => {
          game.select(index);
        }}
        onFocus={() => {
          keys.tabStop.focus(index);
        }}
        onKeyDown={(event) => {
          keys.onKeyDown(index, event);
        }}
      >
        <SquareContent view={view} />
      </button>
    </div>
  );
}

// The board is a grid with rows, so a screen reader can tell the row and the column of each square.
// The rows use the columns of the board (subgrid), so the squares look the same as on the other boards.
// The help text tells the keys, also the X key.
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
        className={shared.grid}
        style={gridStyle(size)}
      >
        {all.map((row) => (
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a table with a CSS grid loses its table role in some browsers.
          <div key={row} role="row" className={shared.row}>
            {all.map((column) => (
              <SquareButton key={column} game={game} index={row * size + column} keys={keys} />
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
