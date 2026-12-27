import type { DropId } from "./puzzle";

// The number keys of the Diffuse board. The arrow keys are in "src/shared/grid.ts".

// The drop of a number key: "1" is the first drop of the level, "2" is the second and "3" is the third.
// A different key gives undefined.
export function dropOfKey(key: string, drops: readonly DropId[]): DropId | undefined {
  return drops[Number(key) - 1];
}
