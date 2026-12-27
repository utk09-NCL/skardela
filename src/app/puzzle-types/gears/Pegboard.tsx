import { useId, useState, type CSSProperties, type KeyboardEvent } from "react";
import shared from "../../../shared/Board.module.css";
import { text } from "../../../text/en";
import styles from "./Board.module.css";
import { ItemButton } from "./ItemButton";
import { gearOfKey, itemAfterArrow } from "./keys";
import { turnTime } from "./motion";
import type { Item } from "./rules-check";
import { toothAngles } from "./teeth";
import type { Game } from "./useGame";

const words = text.gears;

// "--size" is the width of the board in units.
type BoardStyle = CSSProperties & { "--size": number; "--turn-time": string };

// The keyboard of the board: one item has the Tab stop, and the arrow keys move the focus. See "## Controls"
// in "rules.md". The item with the focus is the selected item. The number keys put a gear on the selected peg.
function useItemKeys(game: Game) {
  const [tabStop, setTabStop] = useState(0);
  return {
    tabStop,
    // Some browsers do not give the focus to a button after a click. Thus a click calls this function too,
    // and the Tab stop follows the selection.
    select: (index: number, item: Item) => {
      setTabStop(index);
      game.select(item);
    },
    onKeyDown: (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
      // A key with Ctrl, Alt or Meta is a shortcut of the browser, thus the board does not use it.
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = itemAfterArrow(index, event.key, game.items.length);
      if (target !== undefined) {
        event.preventDefault();
        setTabStop(target);
        return;
      }
      // A held number key acts one time. If not, it puts the gear on and takes it off again and again.
      if (event.repeat) return;
      const teeth = gearOfKey(
        event.key,
        game.keys.map((gear) => gear.teeth),
      );
      if (teeth === undefined) return;
      event.preventDefault();
      game.change(teeth);
    },
  };
}

// The board: the handle gear, the marked gears and the pegs, each at its place in units. See "## Puzzle data".
// The items are a group of buttons in the order of the arrow keys. The help text tells the keys.
// The transition of "rotate" turns all gears in "turnTime". After the turn, the gears stay at their end angle.
export function Pegboard({ game }: { game: Game }) {
  const { board, items, placement, size } = game;
  const keys = useItemKeys(game);
  const helpId = useId();
  const angles = toothAngles(board, placement);
  const style: BoardStyle = { "--size": size, "--turn-time": `${turnTime}ms` };
  return (
    <fieldset className={`${shared.board} ${styles.board}`} aria-describedby={helpId}>
      <legend className="visually-hidden">{words.boardLabel}</legend>
      <div className={styles.items} style={style} data-turning={game.isTurning}>
        {items.map((item, index) => (
          <ItemButton
            // oxlint-disable-next-line react/no-array-index-key -- the items never move.
            key={index}
            game={game}
            item={item}
            phase={angles[index] ?? 0}
            isTabStop={keys.tabStop === index}
            onSelect={() => {
              keys.select(index, item);
            }}
            onKeyDown={(event) => {
              keys.onKeyDown(index, event);
            }}
          />
        ))}
      </div>
      <p id={helpId} className="visually-hidden">
        {words.boardHelp}
      </p>
    </fieldset>
  );
}
