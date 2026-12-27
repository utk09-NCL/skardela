/* oxlint-disable max-lines -- one file holds all board tests: the example, hard, the keyboard and the motion. */
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "../../../shared/state/store";
import { text } from "../../../text/en";
import { Board } from "./Board";
import example from "./examples/diffuse-0000.json";
import { turnTime } from "./motion";
import type { DiffusePuzzle } from "./puzzle";

const words = text.diffuse;
// The example is the rules.md example: an easy board with one red and one blue drop.
const puzzle = example as DiffusePuzzle;
// A hard board. Red drop 1 is late. The correct placement is red drop 1 on row 3, hexagon 4,
// red drop 2 on row 5, hexagon 1 and the blue drop on row 2, hexagon 3.
const hardPuzzle: DiffusePuzzle = {
  ...puzzle,
  id: "diffuse-0001",
  difficulty: "hard",
  cells: ["...#...", ".....#.", ".p..#..", ".p..rpb", ".......", "..##...", "......."],
  late: "red1",
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// This helper finds a hexagon by its row and its number, so the test does not depend on the end of the name.
function hexagon(row: number, number: number): HTMLElement {
  return screen.getByRole("button", { name: new RegExp(`^Row ${row}, hexagon ${number},`, "u") });
}

function button(name: string): HTMLElement {
  return screen.getByRole("button", { name });
}

function status(): HTMLElement {
  return screen.getByRole("status");
}

// The turn and the wrong spreads in the status row, as a screen reader reads them.
function counts(): string {
  const turn = screen.getByText(/^Turn: \d+\.$/u).textContent;
  const wrong = screen.getByText(/^Wrong spreads: \d+\.$/u).textContent;
  return `${turn} ${wrong}`;
}

// A "reduce motion" setting for the hook "useReducedMotion". "src/test/setup.ts" removes "matchMedia".
// The result changes the setting during the game, as the player can do in the system.
function stubReduceMotion(isOn: boolean) {
  let matches = isOn;
  const listeners = new Set<() => void>();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return matches && query === "(prefers-reduced-motion: reduce)";
    },
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
  return (next: boolean) => {
    matches = next;
    for (const listener of listeners) listener();
  };
}

type User = ReturnType<typeof userEvent.setup>;

// Tab moves the focus to the drop keys and the buttons, in the order of rules.md.
async function tabThroughKeys(user: User) {
  for (const name of ["Red drop", "Blue drop", "Undo", "Spread"]) {
    // oxlint-disable-next-line no-await-in-loop -- each Tab starts from the button of the Tab before it.
    await user.tab();
    expect(button(name)).toHaveFocus();
  }
}

// The player selects a hexagon, then the key of a drop.
async function put(user: User, name: string, row: number, number: number) {
  await user.click(hexagon(row, number));
  await user.click(button(name));
}

// Steps 1 to 4 of the example: a drop, a drop on a wall, a second drop and a wrong spread.
async function playStepsOneToFour(user: User) {
  await put(user, "Red drop", 1, 2);
  expect(status()).toHaveTextContent("The red drop is on row 1, hexagon 2.");
  expect(hexagon(1, 2)).toHaveAccessibleName("Row 1, hexagon 2, red drop");
  await put(user, "Blue drop", 4, 4);
  expect(status()).toHaveTextContent("A drop cannot go on a wall.");
  await put(user, "Blue drop", 2, 4);
  expect(status()).toHaveTextContent("The blue drop is on row 2, hexagon 4.");

  await user.click(button("Spread"));
  expect(status()).toHaveTextContent(
    "The spread stopped at turn 4. 2 of 3 marks match. Wrong spreads: 1.",
  );
  expect(status()).toHaveAttribute("data-wrong", "true");
  expect(counts()).toBe("Turn: 4. Wrong spreads: 1.");
  expect(hexagon(1, 3)).toHaveAccessibleName("Row 1, hexagon 3, mark: red, red, matches");
  expect(hexagon(1, 3)).toHaveTextContent("✓");
  expect(hexagon(4, 1)).toHaveAccessibleName("Row 4, hexagon 1, mark: purple, red, does not match");
  expect(hexagon(4, 1)).toHaveTextContent("✗");
  expect(hexagon(3, 3)).toHaveAccessibleName("Row 3, hexagon 3, purple");
  expect(hexagon(3, 3)).toHaveAttribute("data-colour", "purple");
}

describe("diffuse board start", () => {
  it("shows the hexagons, the numbers and the keys of the rules.md example", () => {
    render(<Board puzzle={puzzle} />);
    expect(status()).toHaveTextContent("Select a hexagon. Then select a drop.");
    expect(counts()).toBe("Turn: 0. Wrong spreads: 0.");
    expect(screen.getByRole("grid", { name: words.boardLabel(5) })).toBeInTheDocument();
    expect(screen.getAllByRole("gridcell")).toHaveLength(25);
    expect(hexagon(1, 1)).toHaveAccessibleName("Row 1, hexagon 1, empty");
    expect(hexagon(1, 5)).toHaveAccessibleName("Row 1, hexagon 5, wall");
    expect(hexagon(1, 5)).toHaveAttribute("data-wall", "true");
    expect(hexagon(4, 1)).toHaveAccessibleName("Row 4, hexagon 1, mark: purple, empty");
    // Easy has one red drop, thus its key shows no number.
    expect(button("Red drop")).not.toHaveTextContent(/\d/u);
    // No hexagon is selected at the start.
    expect(screen.queryByRole("button", { pressed: true, name: /^Row/u })).toBeNull();
    // The keys are in the order of the drops, and "Undo" and "Spread" are after them.
    const names = screen.getAllByRole("button").map((item) => item.textContent);
    expect(names.slice(-4)).toEqual(["Red drop", "Blue drop", "Undo", "Spread"]);
  });
});

describe("diffuse board example", () => {
  it("follows the steps of the rules.md example", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await playStepsOneToFour(user);
    expect(screen.queryByTestId("solve-burst")).not.toBeInTheDocument();

    // Step 5: the same placement again does nothing.
    await user.click(button("Spread"));
    expect(status()).toHaveTextContent("Change a drop before the next spread.");
    expect(counts()).toBe("Turn: 4. Wrong spreads: 1.");

    // Step 6: the blue drop moves. The colours clear.
    await put(user, "Blue drop", 3, 4);
    expect(status()).toHaveTextContent("The blue drop is on row 3, hexagon 4.");
    expect(counts()).toBe("Turn: 0. Wrong spreads: 1.");
    expect(hexagon(2, 4)).toHaveAccessibleName("Row 2, hexagon 4, empty");
    expect(hexagon(4, 1)).toHaveAccessibleName("Row 4, hexagon 1, mark: purple, empty");

    // Step 7: the solve.
    await user.click(button("Spread"));
    expect(status()).toHaveTextContent(
      "The spread stopped at turn 4. All 3 marks match. You solved the puzzle with 1 wrong spread.",
    );
    expect(status()).toHaveAttribute("data-solved", "true");
    expect(counts()).toBe("Turn: 4. Wrong spreads: 1.");
    expect(screen.getByTestId("solve-burst")).toBeInTheDocument();

    // The play session saves the solve with the wrong spreads as the mistakes.
    expect(useAppStore.getState().results.at(-1)?.mistakes).toBe(1);
  });

  it("clears the colours with one Undo, and takes back each change", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await user.click(button("Undo"));
    expect(status()).toHaveTextContent("There is no change to undo.");
    await playStepsOneToFour(user);
    await user.click(button("Undo"));
    expect(status()).toHaveTextContent("The blue drop is off the board.");
    expect(counts()).toBe("Turn: 0. Wrong spreads: 1.");
    expect(hexagon(1, 3)).toHaveAccessibleName("Row 1, hexagon 3, mark: red, empty");
    await user.click(button("Spread"));
    expect(status()).toHaveTextContent("Put the blue drop on the board first.");
    await user.click(button("Undo"));
    expect(status()).toHaveTextContent("The red drop is off the board.");
    expect(button("Undo")).toHaveAttribute("aria-disabled", "true");
  });
});

describe("diffuse board notices", () => {
  it("tells why a drop key does nothing, and takes a drop off with the same key", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    expect(button("Red drop")).toHaveAttribute("aria-disabled", "true");
    await user.click(button("Red drop"));
    expect(status()).toHaveTextContent("Select a hexagon first.");
    await put(user, "Red drop", 1, 3);
    expect(status()).toHaveTextContent("A drop cannot go on a mark.");
    await put(user, "Blue drop", 1, 1);
    // The hexagon stays selected after a drop key.
    expect(hexagon(1, 1)).toHaveAttribute("aria-pressed", "true");
    expect(button("Blue drop")).toHaveAttribute("aria-disabled", "false");
    await user.click(button("Red drop"));
    expect(status()).toHaveTextContent("This hexagon has the blue drop.");
    // A select does not change the status text.
    await user.click(hexagon(3, 3));
    expect(status()).toHaveTextContent("This hexagon has the blue drop.");
    await put(user, "Blue drop", 1, 1);
    expect(status()).toHaveTextContent("The blue drop is off the board.");
  });
});

describe("diffuse board spread with no change", () => {
  // The walls close in the first two hexagons of row 1. Thus a spread of the drops there changes no hexagon.
  const closedPuzzle: DiffusePuzzle = {
    ...puzzle,
    id: "diffuse-0002",
    cells: ["..#r.", "##b..", "p....", ".....", "....."],
  };

  // rules.md: "A spread that changes no hexagon is a wrong spread and counts."
  // rules.md: "After a spread, the name of a mark with no colour is for example "Row 2, hexagon 3, mark: purple,
  // no colour, does not match"."
  it("stops at turn 0, and names the marks with no colour", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={closedPuzzle} />);
    await put(user, "Red drop", 1, 1);
    await put(user, "Blue drop", 1, 2);
    await user.click(button("Spread"));
    expect(status()).toHaveTextContent(
      "The spread stopped at turn 0. 0 of 3 marks match. Wrong spreads: 1.",
    );
    expect(counts()).toBe("Turn: 0. Wrong spreads: 1.");
    expect(hexagon(3, 1)).toHaveAccessibleName(
      "Row 3, hexagon 1, mark: purple, no colour, does not match",
    );
    expect(hexagon(3, 1)).toHaveTextContent("✗");
  });
});

describe("diffuse board hard", () => {
  it("names the drops as their keys, and shows +1 on the late drop and on its key", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={hardPuzzle} />);
    const late = "Red drop 1, late";
    expect(button(late)).toHaveTextContent("+1");
    expect(button("Red drop 2")).not.toHaveTextContent("+1");
    await user.click(button("Spread"));
    expect(status()).toHaveTextContent("Put red drop 1 on the board first.");
    await put(user, late, 3, 4);
    expect(status()).toHaveTextContent("Red drop 1 is on row 3, hexagon 4.");
    expect(hexagon(3, 4)).toHaveAccessibleName("Row 3, hexagon 4, red drop 1, late");
    expect(hexagon(3, 4)).toHaveTextContent("+1");
    await user.click(button("Red drop 2"));
    expect(status()).toHaveTextContent("This hexagon has red drop 1.");
    await put(user, "Red drop 2", 5, 1);
    expect(hexagon(5, 1)).toHaveAccessibleName("Row 5, hexagon 1, red drop 2");
    expect(hexagon(5, 1)).not.toHaveTextContent("+1");
    await put(user, "Blue drop", 2, 3);
    expect(status()).toHaveTextContent("The blue drop is on row 2, hexagon 3.");
    await user.click(button("Spread"));
    expect(status()).toHaveTextContent(
      "The spread stopped at turn 6. All 5 marks match. You solved the puzzle with 0 wrong spreads.",
    );
  });
});

describe("diffuse board drop numbers", () => {
  // rules.md: "Hard: each red drop shows its number, 1 or 2, on the board and on its key."
  it("shows the number of each red drop on hard, and no number on the blue drop", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={hardPuzzle} />);
    await put(user, "Red drop 1, late", 3, 4);
    await put(user, "Red drop 2", 5, 1);
    await put(user, "Blue drop", 2, 3);
    expect(hexagon(3, 4)).toHaveTextContent(/^1\+1$/u);
    expect(hexagon(5, 1)).toHaveTextContent(/^2$/u);
    expect(hexagon(2, 3)).toHaveTextContent(/^$/u);
    expect(button("Red drop 1, late")).toHaveTextContent(/^1Red drop 1/u);
    expect(button("Red drop 2")).toHaveTextContent(/^2Red drop 2$/u);
    expect(button("Blue drop")).toHaveTextContent(/^Blue drop$/u);
  });
});

describe("diffuse board held key", () => {
  // rules.md: "Keyboard: a held number key acts one time." The browser sends a held key again with "repeat".
  it("puts a drop one time with a held number key", () => {
    render(<Board puzzle={puzzle} />);
    fireEvent.click(hexagon(3, 3));
    fireEvent.keyDown(hexagon(3, 3), { key: "1" });
    fireEvent.keyDown(hexagon(3, 3), { key: "1", repeat: true });
    expect(status()).toHaveTextContent("The red drop is on row 3, hexagon 3.");
    // The next press of the key takes the drop off.
    fireEvent.keyDown(hexagon(3, 3), { key: "1" });
    expect(status()).toHaveTextContent("The red drop is off the board.");
  });
});

describe("diffuse board keyboard", () => {
  it("selects the hexagon with the focus, and puts the drops with the number keys", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await user.tab();
    expect(hexagon(1, 1)).toHaveFocus();
    expect(hexagon(1, 1)).toHaveAttribute("aria-pressed", "true");
    expect(hexagon(1, 2)).toHaveAttribute("tabindex", "-1");

    // At the edge of the board, the focus stays on the same hexagon.
    await user.keyboard("{ArrowUp}{ArrowLeft}");
    expect(hexagon(1, 1)).toHaveFocus();
    // The up and down arrow keys go to the hexagon with the same number.
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowDown}{ArrowDown}");
    expect(hexagon(3, 3)).toHaveFocus();
    expect(hexagon(3, 3)).toHaveAttribute("aria-pressed", "true");
    expect(hexagon(1, 1)).toHaveAttribute("aria-pressed", "false");

    await user.keyboard("1");
    expect(status()).toHaveTextContent("The red drop is on row 3, hexagon 3.");
    await user.keyboard("{ArrowRight}2");
    expect(status()).toHaveTextContent("The blue drop is on row 3, hexagon 4.");
    // Easy has two drops, thus 3 does nothing. A shortcut of the browser does nothing too.
    await user.keyboard("3{Control>}1{/Control}");
    expect(status()).toHaveTextContent("The blue drop is on row 3, hexagon 4.");

    // The focus can go to a wall and to a mark.
    await user.keyboard("{ArrowDown}1");
    expect(hexagon(4, 4)).toHaveFocus();
    expect(status()).toHaveTextContent("A drop cannot go on a wall.");

    // The keys and the buttons are in the Tab order after the board. The hexagon stays selected.
    await tabThroughKeys(user);
    expect(hexagon(4, 4)).toHaveAttribute("aria-pressed", "true");
  });

  it("moves the Tab stop to a hexagon that a click selects", () => {
    render(<Board puzzle={puzzle} />);
    // "fireEvent" does not give the focus to the button, as some browsers do.
    fireEvent.click(hexagon(3, 3));
    expect(hexagon(3, 3)).toHaveAttribute("aria-pressed", "true");
    expect(hexagon(3, 3)).toHaveAttribute("tabindex", "0");
    expect(hexagon(1, 1)).toHaveAttribute("tabindex", "-1");
  });
});

// The start of the last spread of the example with "reduce motion" off. The focus is on "Spread".
// userEvent waits with real timers, thus the motion tests use "fireEvent" with fake timers, as the Tilt test does.
// "restart" shows the board with a new key, as the page does after Restart.
function startSpread() {
  vi.useFakeTimers();
  const setReduceMotion = stubReduceMotion(false);
  const { rerender } = render(<Board key="first" puzzle={puzzle} />);
  fireEvent.click(hexagon(1, 2));
  fireEvent.click(button("Red drop"));
  fireEvent.click(hexagon(3, 4));
  fireEvent.click(button("Blue drop"));
  button("Spread").focus();
  fireEvent.click(button("Spread"));
  const restart = () => {
    rerender(<Board key="second" puzzle={puzzle} />);
  };
  return { setReduceMotion, restart };
}

function waitTurns(turns: number) {
  act(() => {
    vi.advanceTimersByTime(turnTime * turns);
  });
}

const solvedText =
  "The spread stopped at turn 4. All 3 marks match. You solved the puzzle with 0 wrong spreads.";

describe("diffuse board motion", () => {
  it("shows turn 0 first, then one turn each 300 ms, and the result with the last turn", () => {
    startSpread();
    expect(turnTime).toBe(300);
    expect(counts()).toBe("Turn: 0. Wrong spreads: 0.");
    expect(hexagon(1, 2)).toHaveAttribute("data-colour", "red");
    expect(hexagon(1, 1)).toHaveAccessibleName("Row 1, hexagon 1, empty");
    waitTurns(1);
    expect(counts()).toBe("Turn: 1. Wrong spreads: 0.");
    expect(hexagon(1, 1)).toHaveAccessibleName("Row 1, hexagon 1, red");
    // A mark does not show ✓ or ✗ before the last turn, and the status does not change.
    expect(hexagon(1, 3)).toHaveAccessibleName("Row 1, hexagon 3, mark: red, red");
    waitTurns(2);
    expect(counts()).toBe("Turn: 3. Wrong spreads: 0.");
    expect(status()).toHaveTextContent("The blue drop is on row 3, hexagon 4.");
    waitTurns(1);
    expect(counts()).toBe("Turn: 4. Wrong spreads: 0.");
    expect(status()).toHaveTextContent(solvedText);
    expect(button("Spread")).toHaveFocus();
  });

  it("ignores the keys during the spread, but not a select of a hexagon", () => {
    startSpread();
    waitTurns(1);
    for (const name of ["Red drop", "Blue drop", "Undo", "Spread"]) {
      expect(button(name)).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(button(name));
    }
    fireEvent.click(hexagon(5, 5));
    expect(hexagon(5, 5)).toHaveAttribute("aria-pressed", "true");
    expect(status()).toHaveTextContent("The blue drop is on row 3, hexagon 4.");
    waitTurns(3);
    expect(status()).toHaveTextContent(solvedText);
  });

  it("shows the last turn at once when the player turns on reduce motion during the spread", () => {
    const { setReduceMotion } = startSpread();
    waitTurns(1);
    act(() => {
      setReduceMotion(true);
    });
    expect(counts()).toBe("Turn: 4. Wrong spreads: 0.");
    expect(status()).toHaveTextContent(solvedText);
  });
});

describe("diffuse board restart", () => {
  // rules.md: "Restart takes all drops off the board, clears the colours and the selection, and sets the turn and
  // the wrong spreads to 0. "Undo" cannot take back a change from before Restart."
  it("goes back to the start in the middle of a spread, and stops the spread", () => {
    const { restart } = startSpread();
    waitTurns(2);
    expect(counts()).toBe("Turn: 2. Wrong spreads: 0.");
    restart();
    expect(vi.getTimerCount()).toBe(0);
    waitTurns(4);
    expect(status()).toHaveTextContent("Select a hexagon. Then select a drop.");
    expect(counts()).toBe("Turn: 0. Wrong spreads: 0.");
    expect(hexagon(1, 1)).toHaveAccessibleName("Row 1, hexagon 1, empty");
    expect(hexagon(1, 2)).toHaveAccessibleName("Row 1, hexagon 2, empty");
    expect(screen.queryByRole("button", { pressed: true, name: /^Row/u })).toBeNull();
    fireEvent.click(button("Undo"));
    expect(status()).toHaveTextContent("There is no change to undo.");
  });
});

describe("diffuse board end", () => {
  it("ignores each drop key, Undo and Spread after the solve, but not a select", async () => {
    stubReduceMotion(true);
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await put(user, "Red drop", 1, 2);
    await put(user, "Blue drop", 3, 4);
    await user.click(button("Spread"));
    expect(status()).toHaveTextContent(solvedText);
    await user.click(hexagon(2, 1));
    expect(hexagon(2, 1)).toHaveAttribute("aria-pressed", "true");
    for (const name of ["Red drop", "Blue drop", "Undo", "Spread"]) {
      expect(button(name)).toHaveAttribute("aria-disabled", "true");
      // oxlint-disable-next-line no-await-in-loop -- the player selects one button after the other.
      await user.click(button(name));
    }
    await user.keyboard("1");
    expect(status()).toHaveTextContent(solvedText);
    expect(counts()).toBe("Turn: 4. Wrong spreads: 0.");
    expect(hexagon(3, 4)).toHaveAccessibleName("Row 3, hexagon 4, blue drop");
  });
});
