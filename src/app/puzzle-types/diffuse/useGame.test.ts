import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import example from "./examples/diffuse-0000.json";
import type { Move } from "./machine";
import type { DiffusePuzzle } from "./puzzle";
import { useGame } from "./useGame";

// The test replaces the move log, so it can check each move that the hook gives to the log.
const { onMove } = vi.hoisted(() => ({ onMove: vi.fn<(move: Move) => void>() }));
vi.mock(import("./log"), () => ({ createMoveLog: () => onMove }));

// The example is the rules.md example. The red drop on row 1, hexagon 2 and the blue drop on row 3, hexagon 4 solve it.
const puzzle = example as DiffusePuzzle;

// The index of a hexagon from its row and its number in "rules.md", from 1.
const at = (row: number, number: number) => (row - 1) * 5 + number - 1;

// "src/test/setup.ts" removes "matchMedia". This stub gives the setting "reduce motion" to "useReducedMotion".
function stubReduceMotion(isOn: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: isOn && query === "(prefers-reduced-motion: reduce)",
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

// In these tests, all calls in one "act" use the same render, as fast clicks can do.
// Each event must still apply to the latest state.
describe("diffuse game hook with many events in one React batch", () => {
  it("spreads the latest placement at once when the browser cannot tell the setting", () => {
    const { result } = renderHook(() => useGame(puzzle));
    expect(result.current.isInstant).toBe(true);
    act(() => {
      result.current.select(at(1, 2));
      result.current.drop("red1");
      result.current.select(at(3, 4));
      result.current.drop("blue");
      result.current.spread();
      result.current.undo();
    });
    expect(result.current.isSolved).toBe(true);
    expect(result.current.turn).toBe(4);
    expect(result.current.turnsLeft).toBe(0);
    expect(result.current.score).toBe(0);
  });

  it("ignores each drop, Undo and Spread during a spread when reduce motion is off", () => {
    stubReduceMotion(false);
    const { result } = renderHook(() => useGame(puzzle));
    expect(result.current.isInstant).toBe(false);
    act(() => {
      result.current.select(at(1, 2));
      result.current.drop("red1");
      result.current.select(at(3, 4));
      result.current.drop("blue");
      result.current.spread();
      result.current.drop("blue");
      result.current.undo();
      result.current.spread();
    });
    expect(result.current.turn).toBe(0);
    expect(result.current.turnsLeft).toBe(4);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canSpread).toBe(false);
    expect(result.current.canDrop("blue")).toBe(false);
    expect(result.current.viewOf(at(3, 4))).toMatchObject({ drop: "blue", colour: "blue" });
    act(() => {
      result.current.next();
    });
    expect(result.current.turn).toBe(1);
    expect(result.current.isSolved).toBe(false);
  });
});

describe("diffuse game hook moves", () => {
  it("logs each move once and in order, and does not log an event that does nothing", () => {
    onMove.mockClear();
    const { result } = renderHook(() => useGame(puzzle));
    act(() => {
      result.current.drop("red1");
      result.current.select(at(1, 2));
      result.current.drop("red1");
      result.current.spread();
      result.current.select(at(2, 4));
      result.current.drop("blue");
      result.current.spread();
      result.current.spread();
      result.current.undo();
      result.current.select(at(3, 4));
      result.current.drop("blue");
      result.current.spread();
    });
    expect(result.current.isSolved).toBe(true);
    expect(result.current.score).toBe(1);
    expect(onMove.mock.calls.map(([move]) => move)).toMatchObject([
      { type: "drop", drop: "red1", from: null, to: at(1, 2) },
      { type: "drop", drop: "blue", from: null, to: at(2, 4) },
      { type: "spread", turn: 4, matches: 2, isRight: false },
      { type: "undo", drop: "blue", from: at(2, 4), to: null },
      { type: "drop", drop: "blue", from: null, to: at(3, 4) },
      { type: "spread", turn: 4, matches: 3, isRight: true },
    ]);
  });
});
