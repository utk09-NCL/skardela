import type { Teeth } from "./puzzle";

// The keys of the Gears board. See "## Controls" in "rules.md". The items are not in rows and columns, thus the board
// does not use the arrow keys of a square board in "src/shared/grid.ts".

// The item that an arrow key moves to from the item "index", on a board with "count" items.
// Right and down go to the next item. Left and up go to the item before it. At the first and the last item,
// the focus stays on the same item. A key that is not an arrow key gives undefined.
export function itemAfterArrow(index: number, key: string, count: number): number | undefined {
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return Math.min(index + 1, count - 1);
    case "ArrowLeft":
    case "ArrowUp":
      return Math.max(index - 1, 0);
    default:
      return undefined;
  }
}

// The gear of a number key: "1" is the first gear key, "2" is the second and "3" is the third.
// "sizes" is the teeth of each gear key. A different key gives undefined.
export function gearOfKey(key: string, sizes: readonly Teeth[]): Teeth | undefined {
  return sizes[Number(key) - 1];
}
