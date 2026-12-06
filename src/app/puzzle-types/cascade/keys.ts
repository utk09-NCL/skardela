import { placeOf, switchIndex } from "./rules-check";

// The arrow keys of the Cascade board. The switches make a triangle, thus the board does not use the arrow keys of
// a square board in "src/shared/grid.ts". See "## Controls" in "rules.md".
// Enter and Space click the switch button, thus they turn the switch with no code here.

// The switch that an arrow key moves to from the switch "index", on a triangle with "rows" rows.
// Left and right move along the row. Down moves to the switch with the same number in the row below.
// Up moves to the switch with the same number in the row above, or to the last switch of the row above.
// At the edge of the triangle, the focus stays on the same switch. A key that is not an arrow key gives undefined.
export function switchAfterArrow(index: number, key: string, rows: number): number | undefined {
  const { row, place } = placeOf(index);
  switch (key) {
    case "ArrowLeft":
      return switchIndex(row, Math.max(place - 1, 0));
    case "ArrowRight":
      return switchIndex(row, Math.min(place + 1, row));
    case "ArrowDown":
      return row + 1 < rows ? switchIndex(row + 1, place) : index;
    case "ArrowUp":
      return row > 0 ? switchIndex(row - 1, Math.min(place, row - 1)) : index;
    default:
      return undefined;
  }
}
