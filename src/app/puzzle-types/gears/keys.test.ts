import { describe, expect, it } from "vitest";
import { gearOfKey, itemAfterArrow } from "./keys";

describe("gears number keys", () => {
  it("gives the gears in the order of their keys", () => {
    expect(["1", "2", "3"].map((key) => gearOfKey(key, [8, 12, 16]))).toEqual([8, 12, 16]);
    expect(["1", "2"].map((key) => gearOfKey(key, [12, 16]))).toEqual([12, 16]);
  });

  it("gives undefined for a number with no gear and for a different key", () => {
    expect(gearOfKey("2", [8])).toBeUndefined();
    for (const key of ["0", "4", "8", "a", " ", "Enter", "Tab"]) {
      expect(gearOfKey(key, [8, 12, 16])).toBeUndefined();
    }
  });
});

describe("gears arrow keys", () => {
  it("moves right and down to the next item, and left and up to the item before it", () => {
    expect(itemAfterArrow(3, "ArrowRight", 9)).toBe(4);
    expect(itemAfterArrow(3, "ArrowDown", 9)).toBe(4);
    expect(itemAfterArrow(3, "ArrowLeft", 9)).toBe(2);
    expect(itemAfterArrow(3, "ArrowUp", 9)).toBe(2);
  });

  it("stays on the first and the last item", () => {
    expect(itemAfterArrow(0, "ArrowLeft", 9)).toBe(0);
    expect(itemAfterArrow(0, "ArrowUp", 9)).toBe(0);
    expect(itemAfterArrow(8, "ArrowRight", 9)).toBe(8);
    expect(itemAfterArrow(8, "ArrowDown", 9)).toBe(8);
  });

  it("gives undefined for a key that is not an arrow key", () => {
    expect(itemAfterArrow(3, "Home", 9)).toBeUndefined();
    expect(itemAfterArrow(3, "1", 9)).toBeUndefined();
  });
});
