import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { emptySession, usePlaySession } from "../shared/state/playSession";
import { useAppStore } from "../shared/state/store";

// A "findBy" query waits for a page or a board. The default limit of 1 s is too short when the computer is busy.
// This limit is shorter than the 5 s of a test, thus a test that fails still tells which item it did not find.
configure({ asyncUtilTimeout: 4000 });

// jsdom has no workers. The tests make each puzzle directly, without the worker of "src/app/generator.ts".
vi.mock(import("../app/generator"), async () => {
  const { makePuzzle } = await import("../app/puzzle-types/registry");
  return { requestPuzzle: makePuzzle };
});

// jsdom has no "showModal" and no "close" for <dialog>. These small versions set "open",
// and "close" sends the "close" event as a browser does. They do not make the rest of the page inert.
function showModal(this: HTMLDialogElement) {
  this.open = true;
}

function close(this: HTMLDialogElement) {
  if (!this.open) return;
  this.open = false;
  this.dispatchEvent(new Event("close"));
}

if (typeof HTMLDialogElement.prototype.showModal !== "function") {
  HTMLDialogElement.prototype.showModal = showModal;
  HTMLDialogElement.prototype.close = close;
}

// The answer of the jsdom "matchMedia" is "reduce motion is off", thus each animation runs in real time.
// Without "matchMedia", the browser cannot tell, and each move shows at once. See "useReducedMotion".
// A test that needs a setting gives its own "matchMedia" with "vi.stubGlobal".
Reflect.deleteProperty(window, "matchMedia");

afterEach(() => {
  cleanup();
  // Each test starts as a new player, so the saved data and the play session from an earlier test are removed.
  useAppStore.getState().clearData();
  usePlaySession.setState(emptySession);
  localStorage.clear();
});
