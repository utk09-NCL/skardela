import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import example from "./examples/burrow-0000.json";
import type { Move } from "./machine";
import type { BurrowPuzzle } from "./puzzle";
import { useGame } from "./useGame";

// The test replaces the move log, so it can check each move that the hook gives to the log.
const { onMove } = vi.hoisted(() => ({ onMove: vi.fn<(move: Move) => void>() }));
vi.mock(import("./log"), () => ({ createMoveLog: () => onMove }));

// The example is the rules.md example: an easy board with the moles at row 2, column 5 and row 6, column 2.
const puzzle = example as BurrowPuzzle;

// The index of a square from its row and its column in "rules.md", from 1.
const at = (row: number, column: number) => (row - 1) * 6 + (column - 1);

// In these tests, all calls in one "act" use the same render, as fast clicks can do.
// Each event must still apply to the latest state.
describe("burrow game hook with many events in one React batch", () => {
  it("applies each select to the latest mode", () => {
    const { result } = renderHook(() => useGame(puzzle));
    act(() => {
      result.current.setMode("mark");
      result.current.select(at(3, 4));
      result.current.setMode("dig");
      result.current.select(at(3, 4));
      result.current.select(at(3, 3));
    });
    expect(result.current.viewOf(at(3, 4))).toEqual({ kind: "notDug", isMarked: true });
    expect(result.current.viewOf(at(3, 3))).toEqual({ kind: "dug", steps: 3 });
    expect(result.current.score).toBe(1);
  });

  it("counts one empty dig for two digs of the same square", () => {
    const { result } = renderHook(() => useGame(puzzle));
    act(() => {
      result.current.select(at(3, 3));
      result.current.select(at(3, 3));
    });
    expect(result.current.score).toBe(1);
    expect(result.current.notice).toBe("dug");
  });
});

describe("burrow game hook moves", () => {
  it("logs each move once and in order, and does not log a select that does nothing", () => {
    onMove.mockClear();
    const { result } = renderHook(() => useGame(puzzle));
    act(() => {
      result.current.select(at(3, 3));
      result.current.select(at(3, 3));
      result.current.mark(at(3, 4));
      result.current.select(at(3, 4));
      result.current.setMode("mark");
      result.current.setMode("mark");
      result.current.setMode("dig");
      result.current.select(at(2, 5));
      result.current.select(at(6, 2));
    });
    expect(result.current.isSolved).toBe(true);
    expect(result.current.moles).toEqual({ found: 2, total: 2 });
    expect(onMove.mock.calls.map(([move]) => move)).toEqual([
      { type: "dig", index: at(3, 3), steps: 3 },
      { type: "mark", index: at(3, 4), isMarked: true },
      { type: "mode", mode: "mark" },
      { type: "mode", mode: "dig" },
      { type: "dig", index: at(2, 5), steps: 0 },
      { type: "dig", index: at(6, 2), steps: 0 },
    ]);
  });
});
