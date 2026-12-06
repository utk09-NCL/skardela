import { useEffect, useEffectEvent, useState } from "react";
import type { Drop } from "./rules-check";

// The fall of a ball on the screen. See "## Motion" in "rules.md":
// "After "Drop ball", the ball falls one row each 150 ms, along its path. A switch flips when the ball leaves it.
// Then the ball lands in a bin."

// The time of one row of the fall, in milliseconds. The CSS uses the same time. See "Triangle.tsx".
export const rowTime = 150;

// The step of the fall that the screen shows now. Step k is the ball on its way to the switch of row k + 1,
// thus the ball left k switches. The last step is the ball on its way to its bin.
// Each step takes "rowTime". At the end of the last step, it calls "onEnd" one time. It is 0 when no ball falls.
// "instant" is true when "reduce motion" is on or unknown. When the player turns it on during a fall,
// the ball lands at once.
export function useFallStep(falling: Drop | null, instant: boolean, onEnd: () => void): number {
  const [shown, setShown] = useState<{ drop: Drop | null; step: number }>({
    drop: null,
    step: 0,
  });
  const end = useEffectEvent(onEnd);
  useEffect(() => {
    if (falling === null) return;
    if (instant) {
      end();
      return;
    }
    let step = 0;
    const timer = setInterval(() => {
      if (step === falling.passes.length) {
        clearInterval(timer);
        end();
        return;
      }
      step += 1;
      setShown({ drop: falling, step });
    }, rowTime);
    return () => {
      clearInterval(timer);
    };
  }, [falling, instant]);
  // The step of an earlier fall does not apply to a new fall.
  return shown.drop === falling ? shown.step : 0;
}
