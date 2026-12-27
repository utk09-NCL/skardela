import type { CSSProperties, KeyboardEvent } from "react";
import shared from "../../../shared/Board.module.css";
import { useFocusWhen } from "../../../shared/useFocusWhen";
import styles from "./Board.module.css";
import { GearContent } from "./GearContent";
import { radiusOf } from "./puzzle";
import { gearAt, isSameItem, type Item } from "./rules-check";
import { itemName, pegLetter } from "./status";
import type { Game } from "./useGame";

// The place of an item, and the radius of its gear, in units. An empty peg has no radius.
type ItemStyle = CSSProperties & { "--x": number; "--y": number; "--radius"?: number };

type ItemProps = {
  game: Game;
  item: Item;
  phase: number;
  isTabStop: boolean;
  onSelect: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
};

// Each item is a round button at its place. A peg has the same button with a gear and with no gear,
// thus it keeps the focus. The player can always select each item, thus no item has "aria-disabled".
export function ItemButton(props: ItemProps) {
  const { game, item, phase, isTabStop, onSelect, onKeyDown } = props;
  const ref = useFocusWhen(isTabStop);
  const gear = gearAt(game.board, game.placement, item);
  const place = gear ?? (item.type === "peg" ? game.board.pegs[item.index] : undefined);
  const style: ItemStyle = {
    "--x": place?.x ?? 0,
    "--y": place?.y ?? 0,
    "--radius": gear === null ? undefined : radiusOf(gear.teeth),
  };
  return (
    <button
      ref={ref}
      type="button"
      tabIndex={isTabStop ? 0 : -1}
      className={styles.item}
      style={style}
      // This name must be the same as the selector in "Board.module.css".
      data-empty={gear === null}
      aria-label={itemName(game, item)}
      aria-pressed={game.selected !== null && isSameItem(game.selected, item)}
      onClick={onSelect}
      onFocus={onSelect}
      onKeyDown={onKeyDown}
    >
      {gear !== null && <GearContent game={game} item={item} gear={gear} phase={phase} />}
      {gear === null && item.type === "peg" && (
        <span className={shared.peg} aria-hidden="true">
          {pegLetter(item.index)}
        </span>
      )}
    </button>
  );
}
