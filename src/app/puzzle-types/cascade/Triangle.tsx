import { useId, useState, type CSSProperties, type KeyboardEvent } from "react";
import shared from "../../../shared/Board.module.css";
import { useFocusWhen } from "../../../shared/useFocusWhen";
import { text } from "../../../text/en";
import styles from "./Board.module.css";
import { switchAfterArrow } from "./keys";
import { rowTime, useFallStep } from "./motion";
import { placeOf, switchIndex, type Drop, type Side } from "./rules-check";
import { binName, switchName } from "./status";
import type { Game } from "./useGame";

const words = text.cascade;

// ---------- The drawing ----------

// The sizes of the drawing, in units. The CSS uses the same sizes. See "Board.module.css".
// The space between the centres of two switches of a row. Two bins have the same space.
const spacing = 12;
// The space between the centres of two rows of switches.
const rowHeight = 10;
// The centre of the switch of row 1, from the top.
const top = 6;
// The space from the centre of the last row to the top of the bins.
const binGap = 7;
const binHeight = 14;
// The centre of a ball in a bin, from the top of the bin.
const ballInBin = 5;

type Point = { readonly x: number; readonly y: number };

// The width and the height of the drawing of a board with "rows" rows.
function sizeOf(rows: number): { width: number; height: number } {
  return { width: (rows + 1) * spacing, height: binTop(rows) + binHeight + 1 };
}

function binTop(rows: number): number {
  return top + (rows - 1) * rowHeight + binGap;
}

// The centre of a switch. The last row has a bin on each side of each switch, thus each switch is between
// the two switches or bins below it.
function switchPoint(index: number, rows: number): Point {
  const { row, place } = placeOf(index);
  return { x: ((rows + 1) / 2 + place - row / 2) * spacing, y: top + row * rowHeight };
}

// The centre of a ball in the bin "bin".
function binPoint(bin: number, rows: number): Point {
  return { x: (bin + 0.5) * spacing, y: binTop(rows) + ballInBin };
}

// The points of the path of a drop: from the top of the board, through each switch that the ball passed, to its bin.
function pathPoints(drop: Drop, rows: number): Point[] {
  return [
    { x: ((rows + 1) / 2) * spacing, y: 0 },
    ...drop.passes.map((pass) => switchPoint(pass.index, rows)),
    binPoint(drop.bin, rows),
  ];
}

function pointsText(points: readonly Point[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(" ");
}

// The lines from each switch to the two switches or the two bins below it. They show the ways of a ball.
function guideLines(rows: number): { from: Point; to: Point }[] {
  return Array.from({ length: (rows * (rows + 1)) / 2 }, (_, index) => {
    const { row, place } = placeOf(index);
    const from = switchPoint(index, rows);
    const below = [place, place + 1].map((next) =>
      row + 1 < rows
        ? switchPoint(switchIndex(row + 1, next), rows)
        : { x: (next + 0.5) * spacing, y: binTop(rows) },
    );
    return below.map((to) => ({ from, to }));
  }).flat();
}

// The place of an item on the board, for the CSS: "--x" and "--y" in units.
type PlaceStyle = CSSProperties & { "--x": number; "--y": number };

function placeStyle(point: Point): PlaceStyle {
  return { "--x": point.x, "--y": point.y };
}

// "--w" and "--h" are the size of the drawing in units. "--row-time" is the time of one row of the fall.
type BoardStyle = CSSProperties & { "--w": number; "--h": number; "--row-time": string };

// ---------- The switches ----------

// The sides that the switches show now. During a fall, each switch that the ball left shows its flip.
// See "## Motion": "A switch flips when the ball leaves it."
function shownSides(game: Game, step: number): readonly Side[] {
  const { falling, sides } = game;
  if (falling === null) return sides;
  const left = new Set(falling.passes.slice(0, step).map((pass) => pass.index));
  return sides.map((side, index) => (left.has(index) ? (falling.after[index] ?? side) : side));
}

// The keyboard of the switches: one switch has the Tab stop, and the arrow keys move the focus. See "keys.ts".
// Each switch calls "focus" when it gets the focus, also after a click, thus the Tab stop follows the focus.
// Enter and Space click the switch button, thus they turn it.
function useSwitchKeys(rows: number) {
  const [tabStop, setTabStop] = useState(0);
  return {
    tabStop,
    focus: setTabStop,
    onKeyDown: (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
      // A key with Ctrl, Alt or Meta is a shortcut of the browser, thus the board does not use it.
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = switchAfterArrow(index, event.key, rows);
      if (target === undefined) return;
      event.preventDefault();
      setTabStop(target);
    },
  };
}

type SwitchProps = {
  game: Game;
  index: number;
  side: Side;
  keys: ReturnType<typeof useSwitchKeys>;
};

// Each switch is a round button that shows its arrow. A locked switch shows a lock too.
// The focus can go to each switch, also to a locked switch. A switch that does not turn now has "aria-disabled",
// so a screen reader can still read it. A select on it shows why nothing changes. See "Notice" in "machine.ts".
function SwitchButton({ game, index, side, keys }: SwitchProps) {
  const isTabStop = keys.tabStop === index;
  const ref = useFocusWhen(isTabStop);
  const isLocked = (game.locks[index] ?? null) !== null;
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a table cannot have rows of different lengths in a triangle.
    <div role="gridcell">
      <button
        ref={ref}
        type="button"
        tabIndex={isTabStop ? 0 : -1}
        className={styles.switch}
        style={placeStyle(switchPoint(index, game.rows))}
        // These names must be the same as the selectors in "Board.module.css".
        data-side={side}
        data-locked={isLocked}
        aria-label={switchName(game, index, side)}
        aria-disabled={!game.canTurn(index)}
        onClick={() => {
          game.turn(index);
        }}
        onFocus={() => {
          keys.focus(index);
        }}
        onKeyDown={(event) => {
          keys.onKeyDown(index, event);
        }}
      >
        <span aria-hidden="true">{words.symbols[side]}</span>
        {isLocked && (
          <span className={styles.lockBadge} aria-hidden="true">
            <span className={shared.lock} />
          </span>
        )}
      </button>
    </div>
  );
}

// The switches are a grid with one row for each row of the triangle, so a screen reader can tell the row and
// the number of each switch. The help text tells the keys.
function Switches({ game, sides }: { game: Game; sides: readonly Side[] }) {
  const keys = useSwitchKeys(game.rows);
  const helpId = useId();
  const rows = Array.from({ length: game.rows }, (_, row) => row);
  return (
    <>
      <div role="grid" aria-label={words.boardLabel(game.rows)} aria-describedby={helpId}>
        {rows.map((row) => (
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a table cannot have rows of different lengths in a triangle.
          <div key={row} role="row">
            {Array.from({ length: row + 1 }, (_, place) => {
              const index = switchIndex(row, place);
              return (
                <SwitchButton
                  key={index}
                  game={game}
                  index={index}
                  side={sides[index] ?? "right"}
                  keys={keys}
                />
              );
            })}
          </div>
        ))}
      </div>
      <p id={helpId} className="visually-hidden">
        {words.boardHelp}
      </p>
    </>
  );
}

// ---------- The bins and the balls ----------

// A ball is a small filled circle with its number, from 1. It is only decoration: the names of the bins
// and the status tell the balls to a screen reader.
type BallProps = { ball: number; className: string | undefined; style?: PlaceStyle };

function Ball({ ball, className, style }: BallProps) {
  return (
    <span className={`${styles.ball} ${className}`} style={style} aria-hidden="true">
      {ball + 1}
    </span>
  );
}

// The bins are a list under the last row. The bin of a ball shows "1st", "2nd", "3rd" or "4th", and the ball
// when it is in its bin. The bin of the next ball has a thick edge. Its text tells the ball too.
function Bins({ game }: { game: Game }) {
  return (
    <ul className={styles.bins} aria-label={words.binsLabel}>
      {game.bins.map((view, bin) => (
        <li
          // oxlint-disable-next-line react/no-array-index-key -- the bins never move.
          key={bin}
          className={styles.bin}
          style={placeStyle({ x: (bin + 0.5) * spacing, y: binTop(game.rows) })}
          data-has-ball={view.hasBall}
          data-next={!game.isSolved && view.ball === game.ball}
        >
          {view.ball !== null && view.hasBall && <Ball ball={view.ball} className={styles.inBin} />}
          {view.ball !== null && (
            <span className={styles.binText} aria-hidden="true">
              {words.ordinals[view.ball]}
            </span>
          )}
          <span className="visually-hidden">{binName(game, bin)}</span>
        </li>
      ))}
    </ul>
  );
}

// ---------- The board ----------

// The drawing of the board: the triangle of switches, the bins under it, the path line of the last ball,
// and the ball that falls. The lines are in an SVG under the switches. The switches, the bins and the balls
// are HTML on top of it, at the same units. See "Board.module.css".
// During a fall, the ball moves one row in each step of "useFallStep", and the motion sends "land" at the end.
export function Triangle({ game }: { game: Game }) {
  const { rows, falling, path } = game;
  const step = useFallStep(falling, game.instant, game.land);
  const { width, height } = sizeOf(rows);
  const style: BoardStyle = { "--w": width, "--h": height, "--row-time": `${rowTime}ms` };
  const ballAt = falling === null ? undefined : pathPoints(falling, rows)[step + 1];
  return (
    <div className={styles.board} style={style}>
      <svg className={styles.drawing} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        {guideLines(rows).map(({ from, to }) => (
          <line
            key={`${from.x},${from.y} ${to.x},${to.y}`}
            className={styles.guide}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
          />
        ))}
        {path !== null && (
          <polyline
            className={styles.path}
            data-path="last"
            points={pointsText(pathPoints(path, rows))}
          />
        )}
      </svg>
      <Switches game={game} sides={shownSides(game, step)} />
      <Bins game={game} />
      {ballAt !== undefined && (
        <Ball ball={game.ball} className={styles.falling} style={placeStyle(ballAt)} />
      )}
    </div>
  );
}
