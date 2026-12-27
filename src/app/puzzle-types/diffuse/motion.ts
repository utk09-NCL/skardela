import { useEffect, useEffectEvent } from "react";

// The time of a spread on the screen. See "## Motion" in "rules.md":
// "After "Spread", the board shows one turn each 300 ms, from turn 1 to the last turn."

// The time of one turn, in milliseconds. The board shows turn 0 for this time too.
export const turnTime = 300;

// This hook calls "onNext" after each "turnTime" while a spread runs. "turnsLeft" is the number of turns that
// the board does not show yet. It is 0 when no spread runs.
// "isInstant" is true when "reduce motion" is on or unknown. When the player turns it on during a spread,
// the board shows the last turn at once.
export function useTurns(turnsLeft: number, isInstant: boolean, onNext: () => void) {
  const isRunning = turnsLeft > 0;
  const next = useEffectEvent(onNext);
  const finish = useEffectEvent(() => {
    for (let turn = 0; turn < turnsLeft; turn += 1) onNext();
  });
  useEffect(() => {
    if (!isRunning) return;
    if (isInstant) {
      finish();
      return;
    }
    const timer = setInterval(() => {
      next();
    }, turnTime);
    return () => {
      clearInterval(timer);
    };
  }, [isRunning, isInstant]);
}
