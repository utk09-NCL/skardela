/* oxlint-disable max-lines -- one file holds all board tests: the example, the reset, the keyboard and the motion. */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "../../../shared/state/store";
import { text } from "../../../text/en";
import { Board } from "./Board";
import example from "./examples/cascade-0000.json";
import { rowTime } from "./motion";
import type { CascadePuzzle } from "./puzzle";

const words = text.cascade;
// The example is the rules.md example: an easy board. Row 2, switch 1 is locked and points right.
// Ball 1 must land in bin 2, and ball 2 in bin 4.
const puzzle = example as CascadePuzzle;

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// This helper finds a switch by its row and its number, so the test does not depend on the end of the name.
function switchButton(row: number, number: number): HTMLElement {
  return screen.getByRole("button", {
    name: new RegExp(`^Row ${row}, switch ${number},`, "u"),
  });
}

function dropButton(): HTMLElement {
  return screen.getByRole("button", { name: words.drop });
}

function resetButton(): HTMLElement {
  return screen.getByRole("button", { name: words.reset });
}

// The ball and the wrong runs in the status row, as a screen reader reads them.
function counts(): string {
  const ball = screen.getByText(/^Ball: \d+ of \d+\.$/u).textContent;
  const wrong = screen.getByText(/^Wrong runs: \d+\.$/u).textContent;
  return `${ball} ${wrong}`;
}

function binItems(): HTMLElement[] {
  return within(screen.getByRole("list", { name: words.binsLabel })).getAllByRole("listitem");
}

// The names of the bins for a screen reader, from bin 1. The name is the last text of each bin.
// The text before it ("1st" and the ball) is only for the eyes.
function bins(): string[] {
  return binItems().map((item) => item.lastElementChild?.textContent ?? "");
}

// The path line of the last ball. A screen reader does not read the drawing, thus the test finds it by its attribute.
function pathLine(container: HTMLElement): Element | null {
  return container.querySelector('[data-path="last"]');
}

// A "reduce motion" setting for the hook "useReducedMotion". "src/test/setup.ts" removes "matchMedia".
function stubReduceMotion(isOn: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: isOn && query === "(prefers-reduced-motion: reduce)",
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

type User = ReturnType<typeof userEvent.setup>;

// Steps 1 to 3 of the example: a select on the locked switch, three turns and a ball in its bin.
async function playStepsOneToThree(user: User, container: HTMLElement) {
  const status = screen.getByRole("status");
  // Step 1: the locked switch does not turn.
  await user.click(switchButton(2, 1));
  expect(status).toHaveTextContent(words.status.notices.locked);
  expect(switchButton(2, 1)).toHaveAccessibleName("Row 2, switch 1, points right, locked");

  // Step 2: three turns.
  await user.click(switchButton(1, 1));
  expect(status).toHaveTextContent("Row 1, switch 1 points left.");
  await user.click(switchButton(2, 2));
  await user.click(switchButton(3, 2));
  expect(status).toHaveTextContent("Row 3, switch 2 points left.");
  expect(switchButton(3, 2)).toHaveAccessibleName("Row 3, switch 2, points left");
  expect(switchButton(3, 2)).toHaveAttribute("data-side", "left");
  expect(switchButton(3, 2)).toHaveTextContent(words.symbols.left);

  // Step 3: ball 1 lands in bin 2. Row 1, switch 1 and row 3, switch 2 flip to the right.
  await user.click(dropButton());
  expect(status).toHaveTextContent("Ball 1 landed in bin 2, its bin. Drop ball 2.");
  expect(counts()).toBe("Ball: 2 of 2. Wrong runs: 0.");
  expect(switchButton(1, 1)).toHaveAccessibleName("Row 1, switch 1, points right");
  expect(switchButton(3, 2)).toHaveAccessibleName("Row 3, switch 2, points right");
  expect(bins()[1]).toBe("Bin 2, for ball 1, ball 1 is in it");
  expect(binItems()[1]).toHaveAttribute("data-has-ball", "true");
  expect(pathLine(container)).not.toBeNull();
}

// Steps 4 and 5 of the example: a select during the run and a wrong run.
async function playStepsFourAndFive(user: User, container: HTMLElement) {
  const status = screen.getByRole("status");
  // Step 4: during the run, a switch does not turn.
  await user.click(switchButton(3, 3));
  expect(status).toHaveTextContent("The switches are fixed until the run ends. Drop ball 2.");
  expect(switchButton(3, 3)).toHaveAccessibleName("Row 3, switch 3, points right");

  // Step 5: ball 2 lands in bin 3. The run ends, and the switches go back to their sides after step 2.
  await user.click(dropButton());
  expect(status).toHaveTextContent(
    "Ball 2 landed in bin 3. Its bin is bin 4. The run ends. Wrong runs: 1.",
  );
  expect(status).toHaveAttribute("data-wrong", "true");
  expect(counts()).toBe("Ball: 1 of 2. Wrong runs: 1.");
  expect(switchButton(1, 1)).toHaveAccessibleName("Row 1, switch 1, points left");
  expect(switchButton(3, 2)).toHaveAccessibleName("Row 3, switch 2, points left");
  expect(bins()[1]).toBe("Bin 2, for ball 1");
  expect(binItems()[1]).toHaveAttribute("data-has-ball", "false");
  // The line shows the path of the wrong ball.
  expect(pathLine(container)).not.toBeNull();
}

describe("cascade board start", () => {
  it("shows the switches, the bins, the ball and the wrong runs of the rules.md example", () => {
    render(<Board puzzle={puzzle} />);
    expect(screen.getByRole("status")).toHaveTextContent(words.status.start);
    expect(counts()).toBe("Ball: 1 of 2. Wrong runs: 0.");
    expect(screen.getByRole("grid", { name: words.boardLabel(3) })).toBeInTheDocument();
    expect(switchButton(1, 1)).toHaveAccessibleName("Row 1, switch 1, points right");
    expect(switchButton(1, 1)).toHaveTextContent(words.symbols.right);
    expect(switchButton(2, 1)).toHaveAccessibleName("Row 2, switch 1, points right, locked");
    // A locked switch shows the lock drawing in a badge, as well as its arrow. A switch that is not locked has no badge.
    expect(switchButton(2, 1)).toHaveAttribute("data-locked", "true");
    expect(switchButton(2, 1).querySelector("span > span")).not.toBeNull();
    expect(switchButton(1, 1)).toHaveAttribute("data-locked", "false");
    expect(switchButton(1, 1).querySelector("span > span")).toBeNull();
    expect(switchButton(2, 1)).toHaveAttribute("aria-disabled", "true");
    expect(switchButton(3, 3)).toHaveAttribute("aria-disabled", "false");
    expect(bins()).toEqual([
      "Bin 1, no ball",
      "Bin 2, for ball 1",
      "Bin 3, no ball",
      "Bin 4, for ball 2",
    ]);
    // The bin of a ball shows "1st" or "2nd". The bin of the next ball has a thick edge.
    expect(binItems()[1]).toHaveTextContent("1st");
    expect(binItems()[3]).toHaveTextContent("2nd");
    expect(binItems()[1]).toHaveAttribute("data-next", "true");
    // Each switch that is not locked points right, thus "Reset switches" does nothing.
    expect(resetButton()).toHaveAttribute("aria-disabled", "true");
    expect(dropButton()).toHaveAttribute("aria-disabled", "false");
  });
});

describe("cascade board example", () => {
  it("follows the steps of the rules.md example", async () => {
    const user = userEvent.setup();
    const { container } = render(<Board puzzle={puzzle} />);
    await playStepsOneToThree(user, container);
    await playStepsFourAndFive(user, container);
    expect(screen.queryByTestId("solve-burst")).not.toBeInTheDocument();

    // Step 6: a turn removes the path line.
    await user.click(switchButton(2, 2));
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Row 2, switch 2 points right.");
    expect(pathLine(container)).toBeNull();

    // Steps 7 and 8: both balls land in their bins.
    await user.click(dropButton());
    expect(status).toHaveTextContent("Ball 1 landed in bin 2, its bin. Drop ball 2.");
    await user.click(dropButton());
    expect(status).toHaveTextContent(
      "Ball 2 landed in bin 4, its bin. You solved the puzzle with 1 wrong run.",
    );
    expect(status).toHaveAttribute("data-solved", "true");
    expect(counts()).toBe("Ball: 2 of 2. Wrong runs: 1.");
    expect(bins()[3]).toBe("Bin 4, for ball 2, ball 2 is in it");
    expect(screen.getByTestId("solve-burst")).toBeInTheDocument();

    // The play session saves the solve with the wrong runs as the mistakes.
    const { solved, results } = useAppStore.getState();
    expect(solved).toEqual([puzzle.id]);
    expect(results.at(-1)?.mistakes).toBe(1);
  });
});

describe("cascade board end", () => {
  it("ignores each select of a switch, Drop ball and Reset switches after the solve", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await user.click(switchButton(1, 1));
    await user.click(switchButton(3, 2));
    await user.click(dropButton());
    await user.click(dropButton());
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("You solved the puzzle with 0 wrong runs.");

    expect(dropButton()).toHaveAttribute("aria-disabled", "true");
    expect(resetButton()).toHaveAttribute("aria-disabled", "true");
    expect(switchButton(1, 1)).toHaveAttribute("aria-disabled", "true");
    await user.click(switchButton(1, 1));
    await user.click(switchButton(2, 1));
    await user.click(dropButton());
    await user.click(resetButton());
    expect(status).toHaveTextContent(
      "Ball 2 landed in bin 4, its bin. You solved the puzzle with 0 wrong runs.",
    );
    expect(counts()).toBe("Ball: 2 of 2. Wrong runs: 0.");
  });
});

describe("cascade board reset", () => {
  it("turns each switch that is not locked to the right, and removes the path line", async () => {
    const user = userEvent.setup();
    const { container } = render(<Board puzzle={puzzle} />);
    await user.click(switchButton(1, 1));
    await user.click(switchButton(3, 1));
    // Ball 1 goes left, right at the locked switch, and right: bin 3. It is a wrong run.
    await user.click(dropButton());
    expect(pathLine(container)).not.toBeNull();
    expect(resetButton()).toHaveAttribute("aria-disabled", "false");

    await user.click(resetButton());
    expect(screen.getByRole("status")).toHaveTextContent(words.status.reset);
    expect(switchButton(1, 1)).toHaveAccessibleName("Row 1, switch 1, points right");
    expect(switchButton(3, 1)).toHaveAccessibleName("Row 3, switch 1, points right");
    expect(switchButton(2, 1)).toHaveAccessibleName("Row 2, switch 1, points right, locked");
    expect(pathLine(container)).toBeNull();
    expect(resetButton()).toHaveAttribute("aria-disabled", "true");
    expect(counts()).toBe("Ball: 1 of 2. Wrong runs: 1.");
  });

  it("does nothing during a run, and tells why", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await user.click(switchButton(1, 1));
    await user.click(switchButton(3, 2));
    await user.click(dropButton());
    expect(resetButton()).toHaveAttribute("aria-disabled", "true");
    await user.click(resetButton());
    expect(screen.getByRole("status")).toHaveTextContent(
      "The switches are fixed until the run ends. Drop ball 2.",
    );
    expect(switchButton(1, 1)).toHaveAccessibleName("Row 1, switch 1, points right");
  });
});

describe("cascade board keyboard", () => {
  it("has one Tab stop, moves along the triangle with the arrow keys, and turns with Enter and Space", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await user.tab();
    expect(switchButton(1, 1)).toHaveFocus();
    expect(switchButton(2, 1)).toHaveAttribute("tabindex", "-1");

    // At the edge of the triangle, the focus stays on the same switch.
    await user.keyboard("{ArrowUp}{ArrowLeft}{ArrowRight}");
    expect(switchButton(1, 1)).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowRight}{ArrowRight}");
    expect(switchButton(2, 2)).toHaveFocus();
    // Row 1 has no switch 2, thus the up arrow key goes to the last switch of row 1.
    await user.keyboard("{ArrowUp}");
    expect(switchButton(1, 1)).toHaveFocus();

    // Enter and Space turn the switch with the focus. Two turns put it back to its first side.
    await user.keyboard("{Enter}");
    expect(switchButton(1, 1)).toHaveAccessibleName("Row 1, switch 1, points left");
    await user.keyboard(" ");
    expect(switchButton(1, 1)).toHaveAccessibleName("Row 1, switch 1, points right");
    expect(screen.getByRole("status")).toHaveTextContent("Row 1, switch 1 points right.");

    // The focus can go to a locked switch. Enter on it does nothing.
    await user.keyboard("{ArrowDown}{Enter}");
    expect(switchButton(2, 1)).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent(words.status.notices.locked);
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(switchButton(3, 1)).toHaveFocus();

    // The buttons are in the Tab order after the switches.
    await user.tab();
    expect(dropButton()).toHaveFocus();
    await user.tab();
    expect(resetButton()).toHaveFocus();
  });
});

// The start of a fall with "reduce motion" off: row 1, switch 1 and row 3, switch 2 point left, and the player
// selects "Drop ball" with the focus on it. Ball 1 then falls to bin 2.
// userEvent waits with real timers, thus the motion tests use "fireEvent" with fake timers, as the Tilt test does.
function startFall() {
  vi.useFakeTimers();
  stubReduceMotion(false);
  const rendered = render(<Board puzzle={puzzle} />);
  fireEvent.click(switchButton(1, 1));
  fireEvent.click(switchButton(3, 2));
  dropButton().focus();
  fireEvent.click(dropButton());
  return rendered;
}

describe("cascade board motion", () => {
  it("ignores the inputs during the fall, and keeps the focus", () => {
    const { container } = startFall();
    // During the fall, the buttons keep the focus. The status, the numbers and the switches do not change.
    expect(dropButton()).toHaveFocus();
    expect(dropButton()).toHaveAttribute("aria-disabled", "true");
    expect(resetButton()).toHaveAttribute("aria-disabled", "true");
    expect(switchButton(1, 1)).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(dropButton());
    fireEvent.click(resetButton());
    fireEvent.click(switchButton(3, 3));
    expect(screen.getByRole("status")).toHaveTextContent("Row 3, switch 2 points left.");
    expect(counts()).toBe("Ball: 1 of 2. Wrong runs: 0.");
    expect(switchButton(1, 1)).toHaveAccessibleName("Row 1, switch 1, points left");
    expect(switchButton(3, 3)).toHaveAccessibleName("Row 3, switch 3, points right");
    expect(pathLine(container)).toBeNull();
    expect(dropButton()).toHaveFocus();
  });

  it("flips each switch when the ball leaves it, and lands the ball after the last row", () => {
    const { container } = startFall();
    const status = screen.getByRole("status");
    // After one row, the ball left row 1, switch 1. That switch flips.
    act(() => {
      vi.advanceTimersByTime(rowTime);
    });
    expect(switchButton(1, 1)).toHaveAccessibleName("Row 1, switch 1, points right");
    expect(switchButton(3, 2)).toHaveAccessibleName("Row 3, switch 2, points left");

    // The ball passes 3 rows, and then it goes into its bin. Then it lands.
    act(() => {
      vi.advanceTimersByTime(rowTime * 2);
    });
    expect(switchButton(3, 2)).toHaveAccessibleName("Row 3, switch 2, points right");
    expect(status).toHaveTextContent("Row 3, switch 2 points left.");
    act(() => {
      vi.advanceTimersByTime(rowTime);
    });
    expect(status).toHaveTextContent("Ball 1 landed in bin 2, its bin. Drop ball 2.");
    expect(counts()).toBe("Ball: 2 of 2. Wrong runs: 0.");
    expect(pathLine(container)).not.toBeNull();
    expect(dropButton()).toHaveAttribute("aria-disabled", "false");
    expect(dropButton()).toHaveFocus();
  });
});

describe("cascade board reduce motion", () => {
  it("lands the ball at once when reduce motion is on", async () => {
    stubReduceMotion(true);
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await user.click(dropButton());
    // The start setting sends ball 1 right three times: bin 4.
    expect(screen.getByRole("status")).toHaveTextContent(
      "Ball 1 landed in bin 4. Its bin is bin 2. The run ends. Wrong runs: 1.",
    );
  });
});
