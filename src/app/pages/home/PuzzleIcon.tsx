import type { ReactNode } from "react";
import type { PuzzleType } from "../../puzzle-types/registry";
import styles from "./PuzzleIcon.module.css";

// A small drawing of each puzzle type, on a grid of 24 × 24. Each shape draws with "currentColor",
// and its class sets the colour from a token. Thus the icons follow the theme.
const drawings: { [Type in PuzzleType]: ReactNode } = {
  // A mole looks out of the hills of its burrow, over the ground. The eyes are dark on each theme.
  burrow: (
    <>
      <path
        className={styles.ink}
        d="M2 19 Q 7 9 12 19 Q 17 9 22 19"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle className={styles.accent} cx="12" cy="7" r="4" fill="currentColor" />
      <circle className={styles.moleFace} cx="10.5" cy="6.5" r=".9" fill="currentColor" />
      <circle className={styles.moleFace} cx="13.5" cy="6.5" r=".9" fill="currentColor" />
      <path
        className={styles.muted}
        d="M2 21.5h20"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </>
  ),
  // Three switches of the triangle, the path of a ball through two of them, and the floor of the bins.
  cascade: (
    <>
      <g className={styles.ink} fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="5" r="2.6" />
        <circle cx="7" cy="12" r="2.6" />
        <circle cx="17" cy="12" r="2.6" />
      </g>
      <path
        className={styles.accent}
        d="M12 5 L17 12 L19 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className={styles.ink}
        d="M3 20.5h18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </>
  ),
  // Two red and two blue squares.
  "colour-binary": (
    <>
      <rect className={styles.red} x="3" y="3" width="8" height="8" rx="2" fill="currentColor" />
      <rect className={styles.blue} x="13" y="3" width="8" height="8" rx="2" fill="currentColor" />
      <rect className={styles.blue} x="3" y="13" width="8" height="8" rx="2" fill="currentColor" />
      <rect className={styles.red} x="13" y="13" width="8" height="8" rx="2" fill="currentColor" />
    </>
  ),
  // A red, a blue and a purple hexagon. The purple hexagon is next to the two others.
  diffuse: (
    <>
      <path
        className={styles.red}
        d="M7.3 3 L11.6 5.5 V10.5 L7.3 13 L3 10.5 V5.5 Z"
        fill="currentColor"
      />
      <path
        className={styles.blue}
        d="M16.7 3 L21 5.5 V10.5 L16.7 13 L12.4 10.5 V5.5 Z"
        fill="currentColor"
      />
      <path
        className={styles.purple}
        d="M12 11.2 L16.3 13.7 V18.7 L12 21.2 L7.7 18.7 V13.7 Z"
        fill="currentColor"
      />
    </>
  ),
  // A small gear that turns a large gear. The large gear has a mark at the top.
  gears: (
    <>
      <circle
        className={styles.ink}
        cx="14.5"
        cy="14.5"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle
        className={styles.ink}
        cx="14.5"
        cy="14.5"
        r="7.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeDasharray="1.99 1.99"
      />
      <path
        className={styles.red}
        d="M14.5 14.5 V9.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle
        className={styles.accent}
        cx="5.4"
        cy="5.4"
        r="2.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle
        className={styles.accent}
        cx="5.4"
        cy="5.4"
        r="4.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="1.61 1.61"
      />
    </>
  ),
  // Four squares around the centre letter, where the words cross.
  guzzle: (
    <>
      <g className={styles.ink} fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="2.5" y="9.5" width="5" height="5" rx="1.2" />
        <rect x="16.5" y="9.5" width="5" height="5" rx="1.2" />
        <rect x="9.5" y="2.5" width="5" height="5" rx="1.2" />
        <rect x="9.5" y="16.5" width="5" height="5" rx="1.2" />
      </g>
      <rect
        className={styles.accent}
        x="9.5"
        y="9.5"
        width="5"
        height="5"
        rx="1.2"
        fill="currentColor"
      />
    </>
  ),
  // A laser beam that turns at a mirror and goes up to a monster.
  latics: (
    <>
      <path
        className={styles.accent}
        d="M4 20 L12 12 L12 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className={styles.accent} cx="4" cy="20" r="2.2" fill="currentColor" />
      <path
        className={styles.ink}
        d="M9 15 L15 9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect
        className={styles.monster}
        x="14"
        y="2"
        width="7"
        height="6.5"
        rx="3"
        fill="currentColor"
      />
    </>
  ),
  // The four operators. The equals sign has the accent colour.
  numpuz: (
    <>
      <g className={styles.ink} stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M6.5 4v7M3 7.5h7" />
        <path d="M14.5 4.5l5 5M19.5 4.5l-5 5" />
        <path d="M14 18.5h6" />
      </g>
      <circle className={styles.ink} cx="17" cy="15.5" r="1.2" fill="currentColor" />
      <circle className={styles.ink} cx="17" cy="21.5" r="1.2" fill="currentColor" />
      <path
        className={styles.accent}
        d="M3 17h7M3 20.5h7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  // A planet, the dotted path of the probe, and the ring.
  orbital: (
    <>
      <circle className={styles.ink} cx="11" cy="13" r="4.5" fill="currentColor" />
      <path
        className={styles.muted}
        d="M3 21 C 4 8, 14 3, 21 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="1.5 2.5"
        strokeLinecap="round"
      />
      <circle
        className={styles.accent}
        cx="19"
        cy="18"
        r="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeDasharray="2 1.6"
      />
      <circle className={styles.accent} cx="3" cy="21" r="1.8" fill="currentColor" />
    </>
  ),
  // The board with a red ball that rolls to the outline of its hole.
  tilt: (
    <>
      <rect
        className={styles.ink}
        x="2.5"
        y="2.5"
        width="19"
        height="19"
        rx="4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle className={styles.red} cx="8.5" cy="15.5" r="3" fill="currentColor" />
      <circle
        className={styles.red}
        cx="16"
        cy="8"
        r="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="1.8 1.4"
      />
      <path
        className={styles.accent}
        d="M11.5 12.5 L14 10"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </>
  ),
};

// The icon of a puzzle type on its card. It is only decoration. TypeScript makes sure that each puzzle type has one.
export function PuzzleIcon({ type }: { type: PuzzleType }) {
  return (
    <div className={styles.icon} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24">
        {drawings[type]}
      </svg>
    </div>
  );
}
