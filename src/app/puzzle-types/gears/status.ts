import type { Metric } from "../../../shared/StatusRow";
import { text } from "../../../text/en";
import type { Notice } from "./machine";
import type { Teeth } from "./puzzle";
import { gearAt, touchesOf, type Item } from "./rules-check";
import type { Game } from "./useGame";

const words = text.gears;

// The letter of a peg, from "A".
export function pegLetter(peg: number): string {
  return words.pegLetters[peg] ?? "";
}

// The numbers in the status row: the correct marks and the wrong turns, for example "Correct marks: 0 of 2."
// and "Wrong turns: 0.". The status text already tells the two numbers after each turn (see "statusText").
// Thus the numbers are not live regions, and a screen reader does not read them two times.
export function countsOf(game: Game): Metric[] {
  const marks = game.board.marked.length;
  return [
    {
      label: words.metrics.correctMarks,
      value: words.correctValue(game.correct, marks),
      text: words.correctMarks(game.correct, marks),
      isAnnounced: false,
    },
    {
      label: words.metrics.wrongTurns,
      value: game.score,
      text: words.wrongTurns(game.score),
      isAnnounced: false,
    },
  ];
}

// The name of a gear in a status text, for example "marked gear 1" or "the 12-tooth gear on peg D".
function gearText(game: Game, item: Item): string {
  const { items } = words.status;
  if (item.type === "handle") return items.handle;
  if (item.type === "marked") return items.marked(item.index + 1);
  const teeth = game.placement[item.index] ?? 0;
  return items.peg(teeth, pegLetter(item.index));
}

// The text that tells where a gear is after a change or an "Undo". "teeth" is the gear on the peg now.
function onPegText(game: Game, peg: number, teeth: Teeth): string {
  const touches = touchesOf(game.board, game.placement, peg);
  return words.status.onPeg(
    teeth,
    pegLetter(peg),
    touches.map((item) => gearText(game, item)),
  );
}

// The text that tells why an event did nothing.
function noticeText(game: Game, notice: Notice): string {
  const { notices } = words.status;
  switch (notice.type) {
    case "no-peg":
      return notices.noPeg;
    case "not-in-tray":
      return notices.notInTray(notice.teeth);
    case "overlap":
      return notices.overlap(notice.teeth, pegLetter(notice.peg), gearText(game, notice.item));
    case "no-change":
      return notices.noChange;
    case "tray-not-empty":
      return notices.trayNotEmpty(notice.count);
    case "same":
      return notices.same;
  }
}

// The status text tells the player what to do, what the last move did, or why an event did nothing.
// The status line is a live region, thus a screen reader tells each new text. See "## Screen reader" in "rules.md".
// A select and a turn that runs are not moves, thus they do not change the text.
export function statusText(game: Game): string {
  const { status } = words;
  if (game.notice !== null) return noticeText(game, game.notice);
  const move = game.lastMove;
  if (move === null) return status.start;
  if (move.type === "turn") {
    const marks = game.board.marked.length;
    const result = move.isRight
      ? status.solved(marks, game.score)
      : status.wrong(move.correct, marks, game.score);
    return `${move.isLocked ? status.locked : status.turned} ${result}`;
  }
  // A change of a gear, or an "Undo". The two texts tell where the gear is now.
  if (move.to !== null) return onPegText(game, move.peg, move.to);
  return move.from === null ? status.start : status.inTray(move.from);
}

// The parts of the name of a marked gear that tell the last turn: its direction and its result.
// The two parts are "null" when the mark is at its start, and while the gears turn.
function turnParts(game: Game, index: number) {
  const { parts } = words;
  const result = game.results[index] ?? null;
  if (game.turn === null || result === null) return { direction: null, result: null };
  const direction = game.turn.marked[index] ?? 0;
  const turned = direction === 1 ? parts.turnedClockwise : parts.turnedAnticlockwise;
  return {
    direction: direction === 0 ? parts.didNotTurn : turned,
    result: result ? parts.correct : parts.notCorrect,
  };
}

// The parts of the name of an item. "null" is a part that the item does not have now.
function partsOf(game: Game, item: Item): (string | null)[] {
  const { board, placement } = game;
  const { parts } = words;
  const teeth = gearAt(board, placement, item)?.teeth ?? null;
  if (item.type === "peg") {
    return [parts.peg(pegLetter(item.index)), teeth === null ? parts.empty : parts.gear(teeth)];
  }
  const teethPart = teeth === null ? null : parts.teeth(teeth);
  if (item.type === "handle") return [parts.handle, teethPart];
  const { direction, result } = turnParts(game, item.index);
  return [
    parts.marked(item.index + 1),
    teethPart,
    board.marked[item.index]?.clockwise === true ? parts.mustTurnClockwise : null,
    direction,
    parts.mark(game.marks[item.index] ?? 12),
    result,
  ];
}

// The name of an item for a screen reader, for example "Marked gear 1, 12 teeth, mark at 8 o'clock".
export function itemName(game: Game, item: Item): string {
  return words.itemName(partsOf(game, item).filter((part) => part !== null));
}
