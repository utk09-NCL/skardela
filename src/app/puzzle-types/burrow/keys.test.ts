import { describe, expect, it } from "vitest";
import { isMarkKey } from "./keys";

describe("burrow mark key", () => {
  it("reads the letter x with and without Shift", () => {
    expect(isMarkKey("x")).toBe(true);
    expect(isMarkKey("X")).toBe(true);
  });

  it("gives false for each other key", () => {
    for (const key of ["a", "×", " ", "Enter", "ArrowRight", "Escape"]) {
      expect(isMarkKey(key)).toBe(false);
    }
  });
});
