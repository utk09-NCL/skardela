import type { CSSProperties } from "react";
import shared from "../../../shared/Board.module.css";
import styles from "./Board.module.css";
import type { Item } from "./rules-check";
import type { Teeth } from "./puzzle";

type GearStyle = CSSProperties & {
  "--teeth": number;
  "--phase": string;
  "--hour": number;
  "--turn": string;
};

type Props = {
  teeth: Teeth;
  // The type of the item. It gives the colour. The handle gear also shows a handle, and a marked gear shows a mark.
  type: Item["type"];
  // The angle of the teeth, in degrees. See "teeth.ts".
  phase?: number;
  // The hour of the mark at the start.
  hour?: number;
  // The angle of the turn that the board shows, in degrees. It can be more than one full turn.
  turn?: number;
};

// The drawing of one gear: its teeth, and its handle or its mark. The styles are in "src/shared/Board.module.css",
// because the rules key shows the same drawing. It is only decoration: the name of the item tells the same.
export function GearDrawing({ teeth, type, phase, hour, turn }: Props) {
  const style: GearStyle = {
    "--teeth": teeth,
    "--phase": `${phase ?? 0}deg`,
    "--hour": hour ?? 12,
    "--turn": `${turn ?? 0}deg`,
  };
  return (
    <span
      className={`${shared.gear} ${styles.gear}`}
      data-gear={type === "marked" ? undefined : type}
      style={style}
      aria-hidden="true"
    />
  );
}
