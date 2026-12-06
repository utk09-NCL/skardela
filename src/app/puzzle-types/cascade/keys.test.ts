import { describe, expect, it } from "vitest";
import { switchAfterArrow } from "./keys";
import { switchIndex } from "./rules-check";

// The index of a switch from its row and its number in "rules.md", from 1.
const at = (row: number, number: number) => switchIndex(row - 1, number - 1);

describe("cascade arrow keys", () => {
  it("moves along a row with the left and right arrow keys, and stays at the ends of the row", () => {
    expect(switchAfterArrow(at(3, 2), "ArrowLeft", 3)).toBe(at(3, 1));
    expect(switchAfterArrow(at(3, 2), "ArrowRight", 3)).toBe(at(3, 3));
    expect(switchAfterArrow(at(3, 1), "ArrowLeft", 3)).toBe(at(3, 1));
    expect(switchAfterArrow(at(3, 3), "ArrowRight", 3)).toBe(at(3, 3));
    expect(switchAfterArrow(at(1, 1), "ArrowRight", 3)).toBe(at(1, 1));
  });

  it("moves down to the switch with the same number, and stays on the last row", () => {
    expect(switchAfterArrow(at(1, 1), "ArrowDown", 3)).toBe(at(2, 1));
    expect(switchAfterArrow(at(2, 2), "ArrowDown", 3)).toBe(at(3, 2));
    expect(switchAfterArrow(at(3, 3), "ArrowDown", 3)).toBe(at(3, 3));
  });

  it("moves up to the switch with the same number, or to the last switch of the row above", () => {
    expect(switchAfterArrow(at(3, 2), "ArrowUp", 3)).toBe(at(2, 2));
    expect(switchAfterArrow(at(3, 3), "ArrowUp", 3)).toBe(at(2, 2));
    expect(switchAfterArrow(at(5, 5), "ArrowUp", 5)).toBe(at(4, 4));
    expect(switchAfterArrow(at(1, 1), "ArrowUp", 3)).toBe(at(1, 1));
  });

  it("gives undefined for a key that is not an arrow key", () => {
    for (const key of ["Enter", " ", "a", "Escape", "Tab"]) {
      expect(switchAfterArrow(at(2, 1), key, 3)).toBeUndefined();
    }
  });
});
