/* oxlint-disable max-lines -- one file holds all board tests: the example, hard, the keyboard and the motion. */
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "../../../shared/state/store";
import { text } from "../../../text/en";
import { Board } from "./Board";
import example from "./examples/gears-0000.json";
import { turnTime } from "./motion";
import type { GearsPuzzle } from "./puzzle";

const words = text.gears;
// The example is the rules.md example: an easy board with one 8-tooth gear and one 12-tooth gear in the tray.
const puzzle = example as GearsPuzzle;
// A small board with a gear that must turn clockwise. A 12-tooth gear on peg A and one on peg B touch the handle gear
// and each other, thus they lock the gears. A 12-tooth gear on peg C is alone.
const hardPuzzle: GearsPuzzle = {
  ...puzzle,
  id: "gears-0001",
  difficulty: "hard",
  handle: { x: 50, y: 30, teeth: 8 },
  marked: [{ x: 90, y: 85, teeth: 16, mark: 6, clockwise: true }],
  pegs: [
    { x: 35, y: 50 },
    { x: 65, y: 50 },
    { x: 20, y: 90 },
  ],
  tray: [12, 12],
};

const gear8 = /^8-tooth gear, \d in the tray$/u;
const gear12 = /^12-tooth gear, \d in the tray$/u;

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function button(name: string | RegExp): HTMLElement {
  return screen.getByRole("button", { name });
}

// This helper finds an item by the start of its name, so the test does not depend on the end of the name.
function item(name: string): HTMLElement {
  return button(new RegExp(`^${name},`, "u"));
}

function status(): HTMLElement {
  return screen.getByRole("status");
}

// The correct marks and the wrong turns in the status row, as a screen reader reads them.
function counts(): string {
  const marks = screen.getByText(/^Correct marks: \d+ of \d+\.$/u).textContent;
  const wrong = screen.getByText(/^Wrong turns: \d+\.$/u).textContent;
  return `${marks} ${wrong}`;
}

// The angle of the drawing of a gear on the screen. jsdom does not apply CSS, thus the test reads the CSS value.
function angleOf(name: string): string | undefined {
  const drawing = item(name).querySelector<HTMLElement>('span[style*="--turn"]');
  return drawing?.style.getPropertyValue("--turn");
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

// The player selects a peg, then the key of a gear.
async function put(user: User, peg: string, gear: RegExp) {
  await user.click(item(peg));
  await user.click(button(gear));
}

// Steps 1 to 5 of the example: a gear that does not fit, a gear, a turn that is too early, a second gear
// and a wrong turn.
async function playStepsOneToFive(user: User) {
  await put(user, "Peg A", gear12);
  expect(status()).toHaveTextContent(
    "The 12-tooth gear does not fit on peg A. It overlaps marked gear 1.",
  );
  await put(user, "Peg C", gear8);
  expect(status()).toHaveTextContent(
    "The 8-tooth gear is on peg C. It touches marked gear 1 and marked gear 2.",
  );
  expect(item("Peg C")).toHaveAccessibleName("Peg C, 8-tooth gear");
  expect(button(gear8)).toHaveAccessibleName("8-tooth gear, 0 in the tray");
  await user.click(button("Turn handle"));
  expect(status()).toHaveTextContent("Put all gears on the board first. 1 gear is in the tray.");
  await put(user, "Peg E", gear12);
  expect(status()).toHaveTextContent(
    "The 12-tooth gear is on peg E. It touches the handle gear and marked gear 2.",
  );

  await user.click(button("Turn handle"));
  expect(status()).toHaveTextContent("The gears turned. Correct marks: 1 of 2. Wrong turns: 1.");
  expect(status()).toHaveAttribute("data-wrong", "true");
  expect(counts()).toBe("Correct marks: 1 of 2. Wrong turns: 1.");
  expect(item("Marked gear 1")).toHaveAccessibleName(
    "Marked gear 1, 12 teeth, turned clockwise, mark at 4 o'clock, not correct",
  );
  expect(item("Marked gear 1")).toHaveTextContent("✗");
  expect(item("Marked gear 2")).toHaveAccessibleName(
    "Marked gear 2, 16 teeth, turned clockwise, mark at 12 o'clock, correct",
  );
  expect(item("Marked gear 2")).toHaveTextContent("✓");
}

// Steps 6 and 7 of the example: the same placement again, and a gear that goes back to the tray.
async function playStepsSixAndSeven(user: User) {
  // Step 6: the same placement again does nothing.
  await user.click(button("Turn handle"));
  expect(status()).toHaveTextContent("Change a gear before the next turn.");
  expect(counts()).toBe("Correct marks: 1 of 2. Wrong turns: 1.");

  // Step 7: the same key takes the gear off the board. The marks go back to their start.
  await put(user, "Peg E", gear12);
  expect(status()).toHaveTextContent("The 12-tooth gear is in the tray again.");
  expect(counts()).toBe("Correct marks: 0 of 2. Wrong turns: 1.");
  expect(item("Marked gear 1")).toHaveAccessibleName("Marked gear 1, 12 teeth, mark at 8 o'clock");
  expect(item("Marked gear 1")).toHaveTextContent(/^12$/u);
  expect(angleOf("Marked gear 1")).toBe("0deg");
}

describe("gears board start", () => {
  it("shows the items, the numbers and the keys of the rules.md example", () => {
    render(<Board puzzle={puzzle} />);
    expect(status()).toHaveTextContent("Select an empty peg. Then select a gear.");
    expect(counts()).toBe("Correct marks: 0 of 2. Wrong turns: 0.");
    expect(screen.getByRole("group", { name: words.boardLabel })).toBeInTheDocument();
    // The items are in the order of the arrow keys. Then there are the gear keys, "Undo" and "Turn handle".
    const names = screen.getAllByRole("button").map((one) => one.getAttribute("aria-label"));
    expect(names).toEqual([
      "Handle gear, 8 teeth",
      "Marked gear 1, 12 teeth, mark at 8 o'clock",
      "Marked gear 2, 16 teeth, mark at 6 o'clock",
      ...["A", "B", "C", "D", "E", "F"].map((letter) => `Peg ${letter}, empty`),
      "8-tooth gear, 1 in the tray",
      "12-tooth gear, 1 in the tray",
      null,
      null,
    ]);
    expect(button(gear8)).toHaveTextContent(/^8×1$/u);
    // Each gear shows its teeth, and each empty peg shows its letter.
    expect(item("Marked gear 2")).toHaveTextContent(/^16$/u);
    expect(item("Peg B")).toHaveTextContent(/^B$/u);
    // No item is selected at the start.
    expect(screen.queryByRole("button", { pressed: true })).toBeNull();
  });
});

describe("gears board example", () => {
  it("follows the steps of the rules.md example", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await playStepsOneToFive(user);
    expect(screen.queryByTestId("solve-burst")).not.toBeInTheDocument();

    await playStepsSixAndSeven(user);

    // Steps 8 and 9: the solve.
    await put(user, "Peg D", gear12);
    expect(status()).toHaveTextContent(
      "The 12-tooth gear is on peg D. It touches the handle gear and the 8-tooth gear on peg C.",
    );
    await user.click(button("Turn handle"));
    expect(status()).toHaveTextContent(
      "The gears turned. All 2 marks are correct. You solved the puzzle with 1 wrong turn.",
    );
    expect(status()).toHaveAttribute("data-solved", "true");
    expect(item("Marked gear 2")).toHaveAccessibleName(
      "Marked gear 2, 16 teeth, turned anticlockwise, mark at 12 o'clock, correct",
    );
    expect(screen.getByTestId("solve-burst")).toBeInTheDocument();

    // The play session saves the solve with the wrong turns as the mistakes.
    expect(useAppStore.getState().results.at(-1)?.mistakes).toBe(1);
  });

  it("puts the marks back with one Undo, and takes back each change", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await user.click(button("Undo"));
    expect(status()).toHaveTextContent("There is no change to undo.");
    await playStepsOneToFive(user);
    await user.click(button("Undo"));
    expect(status()).toHaveTextContent("The 12-tooth gear is in the tray again.");
    expect(counts()).toBe("Correct marks: 0 of 2. Wrong turns: 1.");
    expect(item("Marked gear 2")).toHaveAccessibleName(
      "Marked gear 2, 16 teeth, mark at 6 o'clock",
    );
    await user.click(button("Undo"));
    expect(status()).toHaveTextContent("The 8-tooth gear is in the tray again.");
    expect(button("Undo")).toHaveAttribute("aria-disabled", "true");
  });
});

describe("gears board notices", () => {
  it("tells why a gear key does nothing", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    expect(button(gear8)).toHaveAttribute("aria-disabled", "true");
    await user.click(button(gear8));
    expect(status()).toHaveTextContent("Select a peg first.");
    await user.click(button("Turn handle"));
    expect(status()).toHaveTextContent(
      "Put all gears on the board first. 2 gears are in the tray.",
    );
    // The handle gear is not a peg.
    await put(user, "Handle gear", gear8);
    expect(status()).toHaveTextContent("Select a peg first.");
    await put(user, "Peg F", gear8);
    expect(status()).toHaveTextContent("The 8-tooth gear is on peg F. It touches the handle gear.");
    // The peg stays selected after a gear key.
    expect(item("Peg F")).toHaveAttribute("aria-pressed", "true");
    await put(user, "Peg A", gear8);
    expect(status()).toHaveTextContent(
      "No 8-tooth gear is in the tray. Take one off the board first.",
    );
    // A select does not change the status text.
    await user.click(item("Peg B"));
    expect(status()).toHaveTextContent(
      "No 8-tooth gear is in the tray. Take one off the board first.",
    );
  });
});

describe("gears board gears on pegs", () => {
  it("replaces the gear on a peg with the key of a different gear, and Undo puts the first gear back", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await put(user, "Peg E", gear8);
    expect(status()).toHaveTextContent("The 8-tooth gear is on peg E. It touches no gear.");
    await user.click(button(gear12));
    expect(item("Peg E")).toHaveAccessibleName("Peg E, 12-tooth gear");
    expect(button(gear8)).toHaveAccessibleName("8-tooth gear, 1 in the tray");
    await user.click(button("Undo"));
    expect(status()).toHaveTextContent("The 8-tooth gear is on peg E. It touches no gear.");
    expect(item("Peg E")).toHaveAccessibleName("Peg E, 8-tooth gear");
  });

  // rules.md: "The board shows an empty peg on top of a gear that covers it."
  it("can still select an empty peg that a gear covers", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await put(user, "Peg E", gear12);
    expect(item("Peg F")).toHaveAttribute("data-empty", "true");
    expect(item("Peg E")).toHaveAttribute("data-empty", "false");
    await put(user, "Peg F", gear8);
    expect(status()).toHaveTextContent(
      "The 8-tooth gear does not fit on peg F. It overlaps the 12-tooth gear on peg E.",
    );
  });
});

describe("gears board hard", () => {
  it("shows ↻, and tells that a gear must turn clockwise before and after a turn", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={hardPuzzle} />);
    const name = "Marked gear 1, 16 teeth, must turn clockwise";
    expect(item("Marked gear 1")).toHaveAccessibleName(`${name}, mark at 6 o'clock`);
    expect(item("Marked gear 1")).toHaveTextContent("↻");
    await put(user, "Peg A", gear12);
    await put(user, "Peg C", gear12);
    await user.click(button("Turn handle"));
    expect(item("Marked gear 1")).toHaveAccessibleName(
      `${name}, did not turn, mark at 6 o'clock, not correct`,
    );
    expect(item("Marked gear 1")).toHaveTextContent("↻");
  });

  // rules.md: "When the gears are locked, the board shows the result at once."
  it("shows the result of locked gears at once, also when reduce motion is off", () => {
    stubReduceMotion(false);
    render(<Board puzzle={hardPuzzle} />);
    fireEvent.click(item("Peg A"));
    fireEvent.click(button(gear12));
    fireEvent.click(item("Peg B"));
    fireEvent.click(button(gear12));
    expect(status()).toHaveTextContent(
      "The 12-tooth gear is on peg B. It touches the handle gear and the 12-tooth gear on peg A.",
    );
    fireEvent.click(button("Turn handle"));
    expect(status()).toHaveTextContent(
      "The gears are locked, thus no gear turned. Correct marks: 0 of 1. Wrong turns: 1.",
    );
    expect(angleOf("Handle gear")).toBe("0deg");
  });
});

describe("gears board held key", () => {
  // rules.md: "Keyboard: a held number key acts one time." The browser sends a held key again with "repeat".
  it("puts a gear one time with a held number key", () => {
    render(<Board puzzle={puzzle} />);
    fireEvent.click(item("Peg E"));
    fireEvent.keyDown(item("Peg E"), { key: "1" });
    fireEvent.keyDown(item("Peg E"), { key: "1", repeat: true });
    expect(status()).toHaveTextContent("The 8-tooth gear is on peg E. It touches no gear.");
    // The next press of the key takes the gear off.
    fireEvent.keyDown(item("Peg E"), { key: "1" });
    expect(status()).toHaveTextContent("The 8-tooth gear is in the tray again.");
  });
});

describe("gears board keyboard", () => {
  it("selects the item with the focus, and puts the gears with the number keys", async () => {
    const user = userEvent.setup();
    render(<Board puzzle={puzzle} />);
    await user.tab();
    expect(item("Handle gear")).toHaveFocus();
    expect(item("Handle gear")).toHaveAttribute("aria-pressed", "true");
    expect(item("Peg A")).toHaveAttribute("tabindex", "-1");

    // At the first item, the focus stays on the same item.
    await user.keyboard("{ArrowUp}{ArrowLeft}");
    expect(item("Handle gear")).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowDown}{ArrowRight}{ArrowRight}{ArrowDown}");
    expect(item("Peg C")).toHaveFocus();
    expect(item("Peg C")).toHaveAttribute("aria-pressed", "true");
    expect(item("Handle gear")).toHaveAttribute("aria-pressed", "false");

    await user.keyboard("1");
    expect(item("Peg C")).toHaveAccessibleName("Peg C, 8-tooth gear");
    // The focus stays on the peg after its gear changes.
    expect(item("Peg C")).toHaveFocus();
    await user.keyboard("{ArrowRight}2");
    expect(item("Peg D")).toHaveAccessibleName("Peg D, 12-tooth gear");
    // The tray has two sizes, thus 3 does nothing. A shortcut of the browser does nothing too.
    await user.keyboard("3{Control>}2{/Control}");
    expect(item("Peg D")).toHaveAccessibleName("Peg D, 12-tooth gear");

    // The keys and the buttons are in the Tab order after the board. The peg stays selected.
    await tabThroughKeys(user);
    expect(item("Peg D")).toHaveAttribute("aria-pressed", "true");
    await user.keyboard("{Enter}");
    expect(status()).toHaveAttribute("data-solved", "true");
  });

  it("moves the Tab stop to an item that a click selects", () => {
    render(<Board puzzle={puzzle} />);
    // "fireEvent" does not give the focus to the button, as some browsers do.
    fireEvent.click(item("Peg B"));
    expect(item("Peg B")).toHaveAttribute("aria-pressed", "true");
    expect(item("Peg B")).toHaveAttribute("tabindex", "0");
    expect(item("Handle gear")).toHaveAttribute("tabindex", "-1");
  });
});

// Tab moves the focus to the gear keys and the buttons, in the order of rules.md.
async function tabThroughKeys(user: User) {
  for (const name of [gear8, gear12, "Undo", "Turn handle"]) {
    // oxlint-disable-next-line no-await-in-loop -- each Tab starts from the button of the Tab before it.
    await user.tab();
    expect(button(name)).toHaveFocus();
  }
}

// The start of the correct turn of the example with "reduce motion" off. The focus is on "Turn handle".
// userEvent waits with real timers, thus the motion tests use "fireEvent" with fake timers, as the Tilt test does.
// "restart" shows the board with a new key, as the page does after Restart.
function startTurn() {
  vi.useFakeTimers();
  const setReduceMotion = stubReduceMotion(false);
  const { rerender } = render(<Board key="first" puzzle={puzzle} />);
  fireEvent.click(item("Peg C"));
  fireEvent.click(button(gear8));
  fireEvent.click(item("Peg D"));
  fireEvent.click(button(gear12));
  button("Turn handle").focus();
  fireEvent.click(button("Turn handle"));
  const restart = () => {
    rerender(<Board key="second" puzzle={puzzle} />);
  };
  return { setReduceMotion, restart };
}

function wait(milliseconds: number) {
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
}

const placedText =
  "The 12-tooth gear is on peg D. It touches the handle gear and the 8-tooth gear on peg C.";
const solvedText =
  "The gears turned. All 2 marks are correct. You solved the puzzle with 0 wrong turns.";

describe("gears board motion", () => {
  it("turns the gears for 2 seconds, and shows the result when they stop", () => {
    startTurn();
    expect(turnTime).toBe(2000);
    // The handle gear turns one full turn clockwise. The other gears turn 8 ÷ their teeth times.
    expect(angleOf("Handle gear")).toBe("360deg");
    expect(angleOf("Peg D")).toBe("-240deg");
    expect(angleOf("Peg C")).toBe("360deg");
    expect(angleOf("Marked gear 1")).toBe("-240deg");
    expect(angleOf("Marked gear 2")).toBe("-180deg");
    wait(turnTime - 1);
    // Before the gears stop, no text and no number changes.
    expect(status()).toHaveTextContent(placedText);
    expect(counts()).toBe("Correct marks: 0 of 2. Wrong turns: 0.");
    expect(item("Marked gear 1")).toHaveAccessibleName(
      "Marked gear 1, 12 teeth, mark at 8 o'clock",
    );
    wait(1);
    expect(status()).toHaveTextContent(solvedText);
    expect(counts()).toBe("Correct marks: 2 of 2. Wrong turns: 0.");
    // The gears stay at the end of the turn.
    expect(angleOf("Marked gear 1")).toBe("-240deg");
    expect(button("Turn handle")).toHaveFocus();
  });

  it("ignores the keys during the turn, but not a select of an item", () => {
    startTurn();
    for (const name of [gear8, gear12, "Undo", "Turn handle"]) {
      expect(button(name)).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(button(name));
    }
    fireEvent.click(item("Peg F"));
    expect(item("Peg F")).toHaveAttribute("aria-pressed", "true");
    expect(status()).toHaveTextContent(placedText);
    wait(turnTime);
    expect(status()).toHaveTextContent(solvedText);
  });

  it("shows the result at once when the player turns on reduce motion during the turn", () => {
    const { setReduceMotion } = startTurn();
    wait(500);
    act(() => {
      setReduceMotion(true);
    });
    expect(status()).toHaveTextContent(solvedText);
  });
});

describe("gears board restart", () => {
  // rules.md: "Restart puts all gears back in the tray, puts the marks back to their start, clears the selection and
  // sets the wrong turns to 0. "Undo" cannot take back a change from before Restart."
  it("goes back to the start in the middle of a turn, and stops the turn", () => {
    const { restart } = startTurn();
    wait(500);
    restart();
    expect(vi.getTimerCount()).toBe(0);
    wait(turnTime);
    expect(status()).toHaveTextContent("Select an empty peg. Then select a gear.");
    expect(counts()).toBe("Correct marks: 0 of 2. Wrong turns: 0.");
    expect(item("Peg C")).toHaveAccessibleName("Peg C, empty");
    expect(screen.queryByRole("button", { pressed: true })).toBeNull();
    fireEvent.click(button("Undo"));
    expect(status()).toHaveTextContent("There is no change to undo.");
  });
});
