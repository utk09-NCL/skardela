import { describe, expect, it } from "vitest";
import { dropOfKey } from "./keys";
import { levelRules } from "./puzzle";

describe("diffuse number keys", () => {
  it("gives the drops in the order of their keys", () => {
    const { drops } = levelRules.hard;
    expect(["1", "2", "3"].map((key) => dropOfKey(key, drops))).toEqual(["red1", "red2", "blue"]);
    expect(["1", "2"].map((key) => dropOfKey(key, levelRules.easy.drops))).toEqual([
      "red1",
      "blue",
    ]);
  });

  it("gives undefined for a number with no drop and for a different key", () => {
    expect(dropOfKey("3", levelRules.easy.drops)).toBeUndefined();
    for (const key of ["0", "4", "a", " ", "Enter", "Tab"]) {
      expect(dropOfKey(key, levelRules.hard.drops)).toBeUndefined();
    }
  });
});
