import type { Metric } from "../../../shared/StatusRow";
import { text } from "../../../text/en";
import { placeOf, type Side } from "./rules-check";
import type { Game } from "./useGame";

const words = text.cascade;

// The numbers in the status row: the ball and the wrong runs, for example "Ball: 1 of 2." and "Wrong runs: 0.".
// The status text already tells the next ball and the wrong runs after each drop (see "statusText"),
// thus the numbers are not live regions, and a screen reader does not read them two times.
export function countsOf(game: Game): Metric[] {
  const balls = game.targets.length;
  return [
    {
      label: words.metrics.ball,
      value: words.ballValue(game.ball + 1, balls),
      text: words.ball(game.ball + 1, balls),
      isAnnounced: false,
    },
    {
      label: words.metrics.wrongRuns,
      value: game.score,
      text: words.wrongRuns(game.score),
      isAnnounced: false,
    },
  ];
}

// The status text tells the player what to do, what the last move did, or why a select did nothing.
// The status line is a live region, thus a screen reader tells each new text. See "## Screen reader" in "rules.md".
// A ball that falls is not a move yet, thus the text does not change during the fall.
// rules.md: "A text of a select that did nothing, for example "This switch is locked.", also stays until the ball
// lands." "applyInput" keeps the notice until the "land" input.
export function statusText(game: Game): string {
  // The next ball to drop, from 1.
  const next = game.ball + 1;
  if (game.notice === "locked") return words.status.notices.locked;
  if (game.notice === "fixed") return words.status.notices.fixed(next);
  const move = game.lastMove;
  if (move === null) return words.status.start;
  switch (move.type) {
    case "turn": {
      const { row, place } = placeOf(move.index);
      return words.status.turn(row + 1, place + 1, words.sides[move.side]);
    }
    case "reset":
      return words.status.reset;
    case "drop": {
      const ball = move.ball + 1;
      const bin = move.drop.bin + 1;
      if (!move.isRight) {
        const target = (game.targets[move.ball] ?? 0) + 1;
        return words.status.wrong(ball, bin, target, game.score);
      }
      const after = game.isSolved ? words.status.solved(game.score) : words.status.next(next);
      return `${words.status.landed(ball, bin)} ${after}`;
    }
  }
}

// The name of a switch for a screen reader, for example "Row 2, switch 1, points right, locked".
// "side" is the side that the board shows now.
export function switchName(game: Game, index: number, side: Side): string {
  const { row, place } = placeOf(index);
  const isLocked = (game.locks[index] ?? null) !== null;
  return words.switchName(row + 1, place + 1, words.sides[side], isLocked);
}

// The name of a bin for a screen reader, for example "Bin 2, for ball 1, ball 1 is in it" or "Bin 1, no ball".
export function binName(game: Game, bin: number): string {
  const view = game.bins[bin];
  const ball = view?.ball ?? null;
  return words.bin(bin + 1, ball === null ? null : ball + 1, view?.hasBall === true);
}
