import { useEffect, useEffectEvent } from "react";

// The time of a turn on the screen. See "## Motion" in "rules.md":
// "After "Turn handle", the handle gear turns one full turn in 2 seconds. All gears that turn start and stop at the
// same time as the handle gear."

// The time of the turn, in milliseconds. The CSS uses the same time. See "Pegboard.tsx".
export const turnTime = 2000;

// This hook calls "onStop" one time, "turnTime" after the turn starts. "isTurning" is true while the gears turn.
// "isInstant" is true when "reduce motion" is on or unknown. When the player turns it on during a turn,
// the turn stops at once.
export function useTurnStop(isTurning: boolean, isInstant: boolean, onStop: () => void) {
  const stop = useEffectEvent(onStop);
  useEffect(() => {
    if (!isTurning) return;
    if (isInstant) {
      stop();
      return;
    }
    const timer = setTimeout(() => {
      stop();
    }, turnTime);
    return () => {
      clearTimeout(timer);
    };
  }, [isTurning, isInstant]);
}
