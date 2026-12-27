import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import example from "./examples/gears-0000.json";
import type { Move } from "./machine";
import type { GearsPuzzle } from "./puzzle";
import type { Item } from "./rules-check";
import { useGame } from "./useGame";

// The test replaces the move log, so it can check each move that the hook gives to the log.
const { onMove } = vi.hoisted(() => ({ onMove: vi.fn<(move: Move) => void>() }));
vi.mock(import("./log"), () => ({ createMoveLog: () => onMove }));

// The example is the rules.md example. The 8-tooth gear on peg C and the 12-tooth gear on peg D solve it.
const puzzle = example as GearsPuzzle;

// The pegs of the example that the tests use.
const [pegC, pegD, pegE]: [Item, Item, Item] = [
  { type: "peg", index: 2 },
  { type: "peg", index: 3 },
  { type: "peg", index: 4 },
];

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
describe("gears game hook with many events in one React batch", () => {
  it("turns the latest placement at once when the browser cannot tell the setting", () => {
    const { result } = renderHook(() => useGame(puzzle));
    expect(result.current.isInstant).toBe(true);
    act(() => {
      result.current.select(pegC);
      result.current.change(8);
      result.current.select(pegD);
      result.current.change(12);
      result.current.turnHandle();
      result.current.undo();
    });
    expect(result.current.isSolved).toBe(true);
    expect(result.current.isTurning).toBe(false);
    expect(result.current.marks).toEqual([12, 12]);
    expect(result.current.score).toBe(0);
  });

  it("ignores each gear key, Undo and Turn handle during a turn when reduce motion is off", () => {
    stubReduceMotion(false);
    const { result } = renderHook(() => useGame(puzzle));
    expect(result.current.isInstant).toBe(false);
    act(() => {
      result.current.select(pegC);
      result.current.change(8);
      result.current.select(pegD);
      result.current.change(12);
      result.current.turnHandle();
      result.current.change(12);
      result.current.undo();
      result.current.turnHandle();
    });
    expect(result.current.isTurning).toBe(true);
    expect(result.current.placement).toEqual([null, null, 8, 12, null, null]);
    expect(result.current.marks).toEqual([8, 6]);
    expect(result.current.results).toEqual([null, null]);
    expect(result.current.canUndo).toBe(false);
    expect(result.current.canTurn).toBe(false);
    expect(result.current.canChange(12)).toBe(false);
    act(() => {
      result.current.stop();
    });
    expect(result.current.isTurning).toBe(false);
    expect(result.current.isSolved).toBe(true);
  });
});

describe("gears game hook moves", () => {
  it("logs each move once and in order, and does not log an event that does nothing", () => {
    onMove.mockClear();
    const { result } = renderHook(() => useGame(puzzle));
    act(() => {
      result.current.change(8);
      result.current.select(pegC);
      result.current.change(8);
      result.current.turnHandle();
      result.current.select(pegE);
      result.current.change(12);
      result.current.turnHandle();
      result.current.turnHandle();
      result.current.undo();
      result.current.select(pegD);
      result.current.change(12);
      result.current.turnHandle();
    });
    expect(result.current.isSolved).toBe(true);
    expect(result.current.score).toBe(1);
    expect(onMove.mock.calls.map(([move]) => move)).toMatchObject([
      { type: "gear", peg: 2, from: null, to: 8 },
      { type: "gear", peg: 4, from: null, to: 12 },
      { type: "turn", isLocked: false, correct: 1, isRight: false },
      { type: "undo", peg: 4, from: 12, to: null },
      { type: "gear", peg: 3, from: null, to: 12 },
      { type: "turn", isLocked: false, correct: 2, isRight: true },
    ]);
  });
});
