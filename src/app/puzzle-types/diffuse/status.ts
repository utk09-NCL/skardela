import type { Metric } from "../../../shared/StatusRow";
import { positionOf } from "../../../shared/grid";
import { text } from "../../../text/en";
import type { Notice } from "./machine";
import type { DropId } from "./puzzle";
import type { Game } from "./useGame";

const words = text.diffuse;

// The number that a drop shows, or "null" for no number. See "## Board" in "rules.md":
// "Hard: each red drop shows its number, 1 or 2, on the board and on its key."
export function dropNumber(game: Game, drop: DropId): number | null {
  if (drop === "blue" || !game.drops.includes("red2")) return null;
  return drop === "red1" ? 1 : 2;
}

// The names of a drop. Easy and medium have one red drop, thus its name has no number.
// See "## Board" in "rules.md": "Easy and medium have "Red drop" and "Blue drop"."
function namesOf(game: Game, drop: DropId) {
  return drop === "red1" && dropNumber(game, drop) === null ? words.drops.red : words.drops[drop];
}

// The text of the key of a drop, for example "Red drop" or "Red drop 1".
export function keyText(game: Game, drop: DropId): string {
  return words.dropKey(namesOf(game, drop).name);
}

// The name of the key of a drop for a screen reader, for example "Red drop 1, late".
export function keyName(game: Game, drop: DropId): string {
  const name = keyText(game, drop);
  return game.late === drop ? `${name}, ${words.parts.late}` : name;
}

// The numbers in the status row: the turn and the wrong spreads, for example "Turn: 0." and "Wrong spreads: 0.".
// The status text already tells the two numbers after each spread (see "statusText").
// Thus the numbers are not live regions, and a screen reader does not read each turn.
export function countsOf(game: Game): Metric[] {
  return [
    {
      label: words.metrics.turn,
      value: game.turn,
      text: words.turn(game.turn),
      isAnnounced: false,
    },
    {
      label: words.metrics.wrongSpreads,
      value: game.score,
      text: words.wrongSpreads(game.score),
      isAnnounced: false,
    },
  ];
}

// The text that tells why an event did nothing.
function noticeText(game: Game, notice: Notice): string {
  const { notices } = words.status;
  switch (notice.type) {
    case "no-hexagon":
      return notices.noHexagon;
    case "wall":
      return notices.wall;
    case "mark":
      return notices.mark;
    case "taken":
      return notices.taken(namesOf(game, notice.drop).inText);
    case "no-change":
      return notices.noChange;
    case "missing":
      return notices.missing(namesOf(game, notice.drop).inText);
    case "same":
      return notices.same;
  }
}

// The status text tells the player what to do, what the last move did, or why an event did nothing.
// The status line is a live region, thus a screen reader tells each new text. See "## Screen reader" in "rules.md".
// A select and a spread that runs are not moves, thus they do not change the text.
export function statusText(game: Game): string {
  const { status } = words;
  if (game.notice !== null) return noticeText(game, game.notice);
  const move = game.lastMove;
  if (move === null) return status.start;
  if (move.type === "spread") {
    const { matches, isRight } = move;
    const result = isRight
      ? status.solved(game.markCount, game.score)
      : status.wrong(matches, game.markCount, game.score);
    return `${status.stopped(move.turn)} ${result}`;
  }
  // A change of a drop, or an "Undo". The two texts tell where the drop is now.
  const { inText } = namesOf(game, move.drop);
  if (move.to === null) return status.offBoard(inText);
  const { row, column } = positionOf(move.to, game.size);
  return status.onBoard(inText, row + 1, column + 1);
}

// What a hexagon has, for its name. See "## Screen reader" in "rules.md", for example "mark: purple, empty"
// before a spread, and "mark: purple, no colour, does not match" after a spread.
function partsOf(game: Game, index: number): string[] {
  const { isWall, drop, mark, colour, result } = game.viewOf(index);
  const { parts, colours } = words;
  if (isWall) return [parts.wall];
  if (drop !== null) {
    const { name } = namesOf(game, drop);
    return game.late === drop ? [name, parts.late] : [name];
  }
  if (mark === null) return [colour === null ? parts.empty : colours[colour]];
  const content = result === null ? parts.empty : parts.noColour;
  return [
    parts.mark(colours[mark]),
    colour === null ? content : colours[colour],
    ...(result === null ? [] : [result ? parts.match : parts.noMatch]),
  ];
}

// The name of a hexagon for a screen reader, for example "Row 2, hexagon 3, red drop".
export function hexagonName(game: Game, index: number): string {
  const { row, column } = positionOf(index, game.size);
  return words.hexagon(row + 1, column + 1, partsOf(game, index));
}
