import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { useAppStore } from "../../../shared/state/store";
import { text } from "../../../text/en";
import { Board } from "./Board";
import example from "./examples/burrow-0000.json";
import type { BurrowPuzzle } from "./puzzle";

const words = text.burrow;
// The example is the rules.md example: an easy board with the moles at row 2, column 5 and row 6, column 2.
const puzzle = example as BurrowPuzzle;

// A hard board with rocks at row 1, column 2 and row 8, column 8, for the rock tests.
const hardPuzzle: BurrowPuzzle = {
  id: "burrow-hard-1",
  type: "burrow",
  difficulty: "hard",
  author: "skardela",
  license: "CC-BY-4.0",
  board: [
    "M#......",
    "........",
    "...#....",
    "........",
    "....#...",
    "........",
    "M......M",
    "M#.....#",
  ],
};

// This helper finds a square by its row and its column, so the test does not depend on the end of the name.
function square(row: number, column: number): HTMLElement {
  return screen.getByRole("button", {
    name: new RegExp(`^Row ${row}, column ${column},`, "u"),
  });
}

function modeButton(mode: "dig" | "mark"): HTMLElement {
  return screen.getByRole("button", { name: words.modes[mode] });
}

// The found moles and the empty digs in the status row, as a screen reader reads them.
function counts(): string {
  const moles = screen.getByText(/^Moles: \d+ of \d+\.$/u).textContent;
  const empty = screen.getByText(/^Empty digs: \d+\.$/u).textContent;
  return `${moles} ${empty}`;
}

// Steps 1 to 4 of the example: a dig, a select on a dug square, a mark, and a dig on a marked square.
async function playStepsOneToFour(user: ReturnType<typeof userEvent.setup>, status: HTMLElement) {
  // Step 1: the dig shows 3.
  await user.click(square(3, 3));
  expect(square(3, 3)).toHaveAccessibleName("Row 3, column 3, 3 steps to a mole");
  expect(square(3, 3)).toHaveTextContent("3");
  expect(square(3, 3)).toHaveAttribute("data-view", "dug");
  expect(square(3, 3)).toHaveAttribute("data-last", "true");
  expect(status).toHaveTextContent(
    "Row 3, column 3. The nearest mole is 3 steps away. Empty digs: 1.",
  );
  expect(counts()).toBe("Moles: 0 of 2. Empty digs: 1.");

  // Step 2: a select on the dug square does nothing.
  await user.click(square(3, 3));
  expect(status).toHaveTextContent(words.status.notices.dug);
  expect(counts()).toBe("Moles: 0 of 2. Empty digs: 1.");

  // Step 3: mark mode, then a × on row 3, column 4.
  await user.click(modeButton("mark"));
  expect(modeButton("mark")).toHaveAttribute("aria-pressed", "true");
  expect(modeButton("dig")).toHaveAttribute("aria-pressed", "false");
  expect(status).toHaveTextContent(words.status.modes.mark);
  await user.click(square(3, 4));
  expect(square(3, 4)).toHaveAccessibleName("Row 3, column 4, not dug, marked");
  expect(square(3, 4)).toHaveTextContent(words.symbols.mark);
  expect(status).toHaveTextContent("Row 3, column 4 is marked.");

  // Step 4: dig mode. A dig on the marked square does nothing.
  await user.click(modeButton("dig"));
  expect(status).toHaveTextContent(words.status.modes.dig);
  await user.click(square(3, 4));
  expect(status).toHaveTextContent(words.status.notices.marked);
  expect(square(3, 4)).toHaveAccessibleName("Row 3, column 4, not dug, marked");
  expect(counts()).toBe("Moles: 0 of 2. Empty digs: 1.");
}

// Steps 5 to 9 of the example: three empty digs and the two moles.
async function playStepsFiveToNine(user: ReturnType<typeof userEvent.setup>, status: HTMLElement) {
  await user.click(square(1, 6));
  await user.click(square(1, 4));
  expect(square(1, 4)).toHaveAccessibleName("Row 1, column 4, 2 steps to a mole");
  expect(counts()).toBe("Moles: 0 of 2. Empty digs: 3.");

  // Step 7: the dig finds a mole. The last dug square has the ring.
  await user.click(square(2, 5));
  expect(square(2, 5)).toHaveAccessibleName("Row 2, column 5, mole");
  expect(square(2, 5)).toHaveAttribute("data-view", "mole");
  expect(square(2, 5)).toHaveAttribute("data-last", "true");
  expect(square(1, 4)).toHaveAttribute("data-last", "false");
  expect(status).toHaveTextContent("Row 2, column 5. You found a mole. Moles: 1 of 2.");

  await user.click(square(5, 2));
  expect(status).toHaveTextContent(
    "Row 5, column 2. The nearest mole is 1 step away. Empty digs: 4.",
  );
  expect(screen.queryByTestId("solve-burst")).not.toBeInTheDocument();

  // Step 9: the last mole solves the puzzle. The status tells the dig and then the solve.
  await user.click(square(6, 2));
  expect(status).toHaveTextContent(
    "Row 6, column 2. You found a mole. Moles: 2 of 2. You found all moles with 4 empty digs.",
  );
  expect(status).toHaveAttribute("data-solved", "true");
  expect(counts()).toBe("Moles: 2 of 2. Empty digs: 4.");
  expect(screen.getByTestId("solve-burst")).toBeInTheDocument();
}

describe("burrow board example", () => {
  it("shows the start of the rules.md example", () => {
    render(<Board puzzle={puzzle} />);
    expect(screen.getByRole("status")).toHaveTextContent(words.status.modes.dig);
    expect(counts()).toBe("Moles: 0 of 2. Empty digs: 0.");
    expect(modeButton("dig")).toHaveAttribute("aria-pressed", "true");
    expect(modeButton("mark")).toHaveAttribute("aria-pressed", "false");
    // The player does not see a mole until the player digs its square.
    expect(square(2, 5)).toHaveAccessibleName("Row 2, column 5, not dug");
    expect(square(2, 5)).toHaveTextContent("");
    expect(square(2, 5)).toHaveAttribute("data-view", "notDug");
  });

  it("follows the steps of the rules.md example", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    const status = screen.getByRole("status");
    await playStepsOneToFour(user, status);
    await playStepsFiveToNine(user, status);

    // The play session saves the solve with the empty digs as the mistakes.
    const { solved, results } = useAppStore.getState();
    expect(solved).toEqual([puzzle.id]);
    expect(results.at(-1)?.mistakes).toBe(4);

    // After the solve, the game ignores all digs, marks and changes of mode.
    expect(square(1, 1)).toHaveAttribute("aria-disabled", "true");
    expect(modeButton("mark")).toHaveAttribute("aria-disabled", "true");
    await user.click(square(1, 1));
    await user.click(modeButton("mark"));
    square(1, 1).focus();
    await user.keyboard("x");
    expect(square(1, 1)).toHaveAccessibleName("Row 1, column 1, not dug");
    expect(modeButton("dig")).toHaveAttribute("aria-pressed", "true");
    expect(counts()).toBe("Moles: 2 of 2. Empty digs: 4.");
    expect(status).toHaveTextContent("You found all moles with 4 empty digs.");
  });
});

describe("burrow board keyboard", () => {
  it("has one Tab stop, moves with the arrow keys, digs with Enter and Space, and marks with X", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    const status = screen.getByRole("status");
    await user.tab();
    expect(square(1, 1)).toHaveFocus();
    expect(square(1, 2)).toHaveAttribute("tabindex", "-1");

    // Enter digs the square with the focus. The focus stays on the dug square.
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowRight}{ArrowRight}{Enter}");
    expect(square(3, 3)).toHaveFocus();
    expect(square(3, 3)).toHaveAccessibleName("Row 3, column 3, 3 steps to a mole");

    // X puts a × on a square in dig mode, and removes it. A marked square cannot be dug.
    await user.keyboard("{ArrowRight}x");
    expect(square(3, 4)).toHaveAccessibleName("Row 3, column 4, not dug, marked");
    await user.keyboard(" ");
    expect(status).toHaveTextContent(words.status.notices.marked);
    await user.keyboard("X");
    expect(square(3, 4)).toHaveAccessibleName("Row 3, column 4, not dug");
    expect(status).toHaveTextContent("Row 3, column 4 is not marked.");

    // Space digs the square with the focus.
    await user.keyboard(" ");
    expect(square(3, 4)).toHaveAccessibleName("Row 3, column 4, 2 steps to a mole");
    expect(counts()).toBe("Moles: 0 of 2. Empty digs: 2.");

    // X on a dug square does nothing and does not count.
    await user.keyboard("x");
    expect(status).toHaveTextContent(words.status.notices.dug);
    expect(counts()).toBe("Moles: 0 of 2. Empty digs: 2.");
  });

  it("marks with Enter in mark mode", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await user.click(modeButton("mark"));
    square(4, 4).focus();
    await user.keyboard("{Enter}");
    expect(square(4, 4)).toHaveAccessibleName("Row 4, column 4, not dug, marked");
    await user.keyboard("{Enter}");
    expect(square(4, 4)).toHaveAccessibleName("Row 4, column 4, not dug");
    expect(counts()).toBe("Moles: 0 of 2. Empty digs: 0.");
  });
});

describe("burrow board rocks", () => {
  it("shows each rock, and a select or an X on a rock does nothing", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={hardPuzzle} />);
    const status = screen.getByRole("status");
    expect(counts()).toBe("Moles: 0 of 4. Empty digs: 0.");
    expect(square(1, 2)).toHaveAccessibleName("Row 1, column 2, rock");
    expect(square(1, 2)).toHaveAttribute("data-view", "rock");
    expect(square(1, 2)).toHaveAttribute("aria-disabled", "true");

    await user.click(square(1, 2));
    expect(status).toHaveTextContent(words.status.notices.rock);
    await user.click(modeButton("mark"));
    await user.click(square(1, 2));
    expect(status).toHaveTextContent(words.status.notices.rock);

    // The focus can go to a rock. X on a rock does nothing.
    square(1, 1).focus();
    await user.keyboard("{ArrowRight}");
    expect(square(1, 2)).toHaveFocus();
    await user.keyboard("x");
    expect(square(1, 2)).toHaveAccessibleName("Row 1, column 2, rock");
    expect(counts()).toBe("Moles: 0 of 4. Empty digs: 0.");
  });
});
