import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import example from "./examples/cascade-0000.json";
import type { Move } from "./machine";
import type { CascadePuzzle } from "./puzzle";
import { switchIndex } from "./rules-check";
import { useGame } from "./useGame";

// The test replaces the move log, so it can check each move that the hook gives to the log.
const { onMove } = vi.hoisted(() => ({ onMove: vi.fn<(move: Move) => void>() }));
vi.mock(import("./log"), () => ({ createMoveLog: () => onMove }));

// The example is the rules.md example. Row 1, switch 1 and row 3, switch 2 to the left solve it.
const puzzle = example as CascadePuzzle;

// The index of a switch from its row and its number in "rules.md", from 1.
const at = (row: number, number: number) => switchIndex(row - 1, number - 1);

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
describe("cascade game hook with many events in one React batch", () => {
  it("drops each ball with the latest setting when the ball lands at once", () => {
    const { result } = renderHook(() => useGame(puzzle));
    expect(result.current.instant).toBe(true);
    act(() => {
      result.current.turn(at(1, 1));
      result.current.turn(at(3, 2));
      result.current.drop();
      result.current.turn(at(3, 3));
      result.current.drop();
      result.current.drop();
    });
    expect(result.current.isSolved).toBe(true);
    expect(result.current.score).toBe(0);
    expect(result.current.ball).toBe(1);
  });

  it("ignores each input except the land during a fall when reduce motion is off", () => {
    stubReduceMotion(false);
    const { result } = renderHook(() => useGame(puzzle));
    expect(result.current.instant).toBe(false);
    act(() => {
      result.current.drop();
      result.current.turn(at(1, 1));
      result.current.reset();
      result.current.drop();
    });
    expect(result.current.falling?.bin).toBe(3);
    expect(result.current.canDrop).toBe(false);
    expect(result.current.canTurn(at(1, 1))).toBe(false);
    expect(result.current.score).toBe(0);
    act(() => {
      result.current.land();
    });
    expect(result.current.falling).toBeNull();
    expect(result.current.score).toBe(1);
    expect(result.current.sides[at(1, 1)]).toBe("right");
  });
});

describe("cascade game hook moves", () => {
  it("logs each move once and in order, and does not log a select that does nothing", () => {
    stubReduceMotion(true);
    onMove.mockClear();
    const { result } = renderHook(() => useGame(puzzle));
    act(() => {
      result.current.turn(at(2, 1));
      result.current.reset();
      result.current.turn(at(1, 1));
      result.current.turn(at(3, 2));
      result.current.drop();
      result.current.turn(at(3, 3));
      result.current.reset();
      result.current.drop();
    });
    expect(result.current.isSolved).toBe(true);
    expect(onMove.mock.calls.map(([move]) => move)).toMatchObject([
      { type: "turn", index: at(1, 1), side: "left" },
      { type: "turn", index: at(3, 2), side: "left" },
      { type: "drop", ball: 0, isRight: true },
      { type: "drop", ball: 1, isRight: true },
    ]);
  });
});
