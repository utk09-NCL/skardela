import type { CSSProperties } from "react";
import shared from "../../../shared/Board.module.css";
import { text } from "../../../text/en";
import styles from "./Board.module.css";
import { GearDrawing } from "./GearDrawing";
import type { Gear } from "./puzzle";
import { turnsOf, type Direction, type Item } from "./rules-check";
import { pegLetter } from "./status";
import type { Game } from "./useGame";

const words = text.gears;

// "--at" is the hour of a badge on a marked gear.
type BadgeStyle = CSSProperties & { "--at": number };

// The direction of an item in the turn that the board shows. It is 0 when the board shows no turn.
function directionOf(game: Game, item: Item): Direction {
  if (game.turn === null) return 0;
  if (item.type === "handle") return game.turn.handle;
  return (item.type === "marked" ? game.turn.marked : game.turn.pegs)[item.index] ?? 0;
}

// The look of a badge is in "src/shared/Board.module.css", because the rules key shows the same ↻.
const badgeClass = `${shared.gearBadge} ${styles.badge}`;

// The badges of a marked gear: ↻ on the gear that must turn clockwise, and ✓ or ✗ after a turn.
// ✓ or ✗ is opposite the mark, and ↻ is a quarter turn from the place of the mark at the start.
// Thus the badges do not cover the mark when the gear does not turn.
function Badges({ game, index }: { game: Game; index: number }) {
  const gear = game.board.marked[index];
  const result = game.results[index] ?? null;
  const signPlace: BadgeStyle = { "--at": (gear?.mark ?? 12) + 9 };
  const resultPlace: BadgeStyle = { "--at": (game.marks[index] ?? 12) + 6 };
  return (
    <>
      {gear?.clockwise === true && (
        <span className={badgeClass} data-badge="clockwise" style={signPlace} aria-hidden="true">
          {words.symbols.clockwise}
        </span>
      )}
      {result !== null && (
        <span
          className={badgeClass}
          data-badge={result ? "correct" : "wrong"}
          style={resultPlace}
          aria-hidden="true"
        >
          {result ? words.symbols.correct : words.symbols.wrong}
        </span>
      )}
    </>
  );
}

// A gear with its number of teeth in the middle. The number does not turn with the gear, so it is easy to read.
// A gear on a peg also shows the letter of its peg, because the status names the peg.
export function GearContent(props: { game: Game; item: Item; gear: Gear; phase: number }) {
  const { game, item, gear, phase } = props;
  const turn = directionOf(game, item) * turnsOf(game.board, gear.teeth) * 360;
  const hour = item.type === "marked" ? game.board.marked[item.index]?.mark : undefined;
  return (
    <>
      <GearDrawing teeth={gear.teeth} type={item.type} phase={phase} hour={hour} turn={turn} />
      <span className={styles.teeth} aria-hidden="true">
        {gear.teeth}
      </span>
      {item.type === "peg" && (
        <span className={styles.letter} aria-hidden="true">
          {pegLetter(item.index)}
        </span>
      )}
      {item.type === "marked" && <Badges game={game} index={item.index} />}
    </>
  );
}
