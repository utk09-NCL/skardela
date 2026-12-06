// The keys of the Burrow board. The arrow keys are in "src/shared/grid.ts".
// Enter and Space click the square button, thus they do the action of the mode with no code here.

// "true" for the X key, with and without Shift. It puts a × on the square with the focus, or removes it, in each mode.
export function isMarkKey(key: string): boolean {
  return key.toLowerCase() === "x";
}
