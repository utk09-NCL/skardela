import type { Metric } from "../../../shared/StatusRow";
import { positionOf } from "../../../shared/grid";
import { text } from "../../../text/en";
import type { Game } from "./useGame";

const words = text.burrow;

// The row and the column of a square, from 1, as in "rules.md".
function placeOf(index: number, size: number): { row: number; column: number } {
  const { row, column } = positionOf(index, size);
  return { row: row + 1, column: column + 1 };
}

// The numbers in the status row: the found moles and the empty digs. The status text already tells them
// after each dig (see "statusText"), thus the numbers are not live regions, and a screen reader does not
// read them two times.
export function countsOf(game: Game): Metric[] {
  const { found, total } = game.moles;
  return [
    {
      label: words.metrics.moles,
      value: words.molesValue(found, total),
      text: words.moles(found, total),
      isAnnounced: false,
    },
    {
      label: words.metrics.emptyDigs,
      value: game.score,
      text: words.emptyDigs(game.score),
      isAnnounced: false,
    },
  ];
}

// The status text tells the player what to do, what the last move did, or why a select did nothing.
// The status line is a live region, thus a screen reader tells each new text. See "## Screen reader" in "rules.md".
// After the solving dig, the text tells the dig first and then the solve, so a screen reader tells both.
export function statusText(game: Game): string {
  if (game.notice !== null) return words.status.notices[game.notice];
  const move = game.lastMove;
  if (move === null) return words.status.modes[game.mode];
  if (move.type === "mode") return words.status.modes[move.mode];
  const { row, column } = placeOf(move.index, game.size);
  if (move.type === "mark") return words.status.mark(row, column, move.isMarked);
  const dig =
    move.steps === 0
      ? words.status.mole(row, column, game.moles.found, game.moles.total)
      : words.status.steps(row, column, move.steps, game.score);
  return game.isSolved ? `${dig} ${words.status.solved(game.score)}` : dig;
}

// The name of a square for a screen reader, for example "Row 2, column 3, not dug" or "Row 4, column 4, rock".
export function squareLabel(game: Game, index: number): string {
  const { row, column } = placeOf(index, game.size);
  const view = game.viewOf(index);
  switch (view.kind) {
    case "notDug":
      return words.square(row, column, view.isMarked ? words.squares.marked : words.squares.notDug);
    case "dug":
      return words.square(row, column, words.squares.steps(view.steps));
    case "mole":
      return words.square(row, column, words.squares.mole);
    case "rock":
      return words.square(row, column, words.squares.rock);
  }
}
