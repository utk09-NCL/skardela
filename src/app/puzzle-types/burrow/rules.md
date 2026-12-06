# Burrow

## Goal

Dig squares to find all the hidden moles. Make the fewest empty digs.

## Board

| Level  | Size  | Moles | Rocks  |
| ------ | ----- | ----- | ------ |
| Easy   | 6 × 6 | 2     | 0      |
| Medium | 7 × 7 | 3     | 0      |
| Hard   | 8 × 8 | 4     | 4 to 8 |

- A square is not dug, dug, a found mole or a rock.
- At the start, each square that is not a rock is not dug. The board shows the rocks, and "Moles: 0 of 2. Empty digs: 0." with the moles of the level.
- The player does not see a mole until the player digs its square.
- A square that is not dug is raised and shows no text. A dug square is flat and shows its number. A found mole shows a mole icon. A rock shows a rock icon. A marked square shows ×. Thus colour is not the only signal.
- The last dug square has a ring.
- Under the board, two buttons select the mode: "Dig" and "Mark ×". At the start, the mode is "Dig".
- At the start, the status says "Select a square to dig it."

## Rules

- Moles hide under some squares. A square has one mole or no mole.
- In dig mode, select a square that is not dug to dig it.
- A dig on a square with no mole shows a number: the steps from this square to the nearest mole.
- Steps go across and up or down, never diagonally. The steps are the rows apart plus the columns apart.
- The number counts all moles, also the moles that the player found. Thus the number on a dug square never changes.
- A dig on the square of a mole finds the mole. The square shows the mole, not a number.
- A dig that does not find a mole is an empty dig.
- The puzzle is solved when the player has found all moles.
- The game checks the board after each dig. The player does not select "Check".
- In mark mode, select a square that is not dug to put a × on it, or to remove its ×. A × helps the player to remember that no mole is there. A mark is not a dig.
- Hard: a rock cannot be dug and cannot be marked. A rock never hides a mole. The steps count across a rock, as across each other square.

## Controls

- Mouse and touch: select "Dig" or "Mark ×", then select a square.
- Keyboard: the board is one Tab stop. The arrow keys move between the squares. Enter or Space does the action of the selected mode on the square with the focus. X puts a × on the square with the focus, or removes it, in each mode.
- The focus can go to each square: also to a dug square, a found mole and a rock.

## Motion

- A dig shows its result at once, with no animation.
- After the solve, the board shows the solve burst, as each other board does. When "reduce motion" is on, the board shows no burst.

## Screen reader

- Each square has a name, for example "Row 2, column 3, not dug", "Row 2, column 3, not dug, marked", "Row 3, column 3, 3 steps to a mole", "Row 2, column 5, mole" or "Row 4, column 4, rock".
- The "Dig" and "Mark ×" buttons tell which mode is selected.
- After a change of mode, the status says "Select a square to dig it." or "Select a square to put a × on it or to remove it."
- After each dig, the status tells the square, the result and the score.
  For example: "Row 3, column 3. The nearest mole is 3 steps away. Empty digs: 1." or "Row 2, column 5. You found a mole. Moles: 1 of 2."
- After each mark, the status says for example "Row 3, column 4 is marked." or "Row 3, column 4 is not marked."

## End

- After the solve, the game ignores all digs and marks.
- The status says for example "You found all moles with 4 empty digs."
- After the solving dig, the status first tells the last dig and then the solve, so the screen reader tells both.
  For example: "Row 6, column 2. You found a mole. Moles: 2 of 2. You found all moles with 4 empty digs."

## Score

- Score: each empty dig. 0 is a perfect solve.
- The board shows the found moles and the empty digs, for example "Moles: 1 of 3. Empty digs: 4."

## Edge cases

- In each mode, a select or an X on a dug square or a found mole does nothing and does not count. The status says "This square is dug."
- In each mode, a select or an X on a rock does nothing and does not count. The status says "This square is a rock."
- In dig mode, a select on a marked square does nothing and does not count. The status says "Remove the × to dig this square." The × keeps the square safe from a dig by mistake.
- A mark does not change the score.
- A mark stays until the player removes it. A dig on a different square does not change it.
- A number is always 1 or more, because the square of a mole shows the mole.
- Two moles can be on squares next to each other.
- There is no undo and no hint, because each dig gives information.
- Restart puts each square back to not dug, removes each ×, sets the mode to "Dig" and sets the empty digs to 0.

## Puzzle data

Each row of `board` has one character for each square:

| Character | Square                |
| --------- | --------------------- |
| `.`       | A square with no mole |
| `M`       | A mole                |
| `#`       | A rock                |

The puzzle has no `answer` field. The moles are in `board`. The game checks each dig with the rules.

The data check refuses a puzzle when:

- `board` does not have the size of its level, or its rows have different lengths.
- `board` has a character that is not in the table.
- The number of moles is not the number of its level.
- Easy or medium has a rock.
- Hard has fewer than 4 rocks or more than 8 rocks.

## Puzzles

- `generator.ts` makes the puzzle of an ID, for example `burrow-hard-1049`: the type, the level and a number. The number is the day number of a daily puzzle, or the number of a random puzzle.
- The same ID always gives the same puzzle, in each browser. Each day has one new puzzle for each level.
- The generator makes a random board from the seed of the ID. Hard: it first puts 4 to 8 rocks on random squares. Then it puts the moles on random squares that are not rocks.
- Each board that passes the data checks has a solution, because the player can dig each square that is not a rock. Thus the generator needs no search.
- Easy has only 630 different boards, and medium has 18,424. From 16 November 2026, the first day of the daily schedules in `src/app/daily.ts`, a daily puzzle does not have the moles and the rocks of a daily puzzle of the last 365 days. Without this rule, an easy board comes back after some weeks.
- A random puzzle and a daily puzzle before 16 November 2026 do not obey the 365-day rule.

## Example

```text
.  .  .  .  .  .
.  .  .  .  M  .
.  .  .  .  .  .
.  .  .  .  .  .
.  .  .  .  .  .
.  M  .  .  .  .
```

The level is easy. The moles are at row 2, column 5 and at row 6, column 2. The player does not see them.
The board shows "Moles: 0 of 2. Empty digs: 0."

1. The player digs row 3, column 3. The square shows 3: the mole at row 2, column 5 is 1 row and 2 columns away.
   The other mole is 4 steps away. Empty digs: 1. No mole is 2 steps or fewer from this square.
2. The player selects row 3, column 3 again. Nothing changes. The status says "This square is dug." Empty digs: 1.
3. The player selects "Mark ×", then row 3, column 4. The square shows ×, because it is only 1 step from row 3, column 3. Empty digs: 1.
4. The player selects "Dig", then row 3, column 4. Nothing changes. The status says "Remove the × to dig this square."
5. The player digs row 1, column 6. The square shows 2. Empty digs: 2. A mole is at row 1, column 4, at row 2, column 5 or at row 3, column 6.
   Each of these squares is 3 steps from row 3, column 3, thus the number 3 does not remove one of them.
6. The player digs row 1, column 4. This step is wrong: the square has no mole. It shows 2. Empty digs: 3.
7. The player digs row 2, column 5. It is 2 steps from row 1, column 4 and 2 steps from row 1, column 6.
   The square shows the mole. Moles: 1 of 2. Empty digs: 3.
8. The player digs row 5, column 2. The square shows 1. Empty digs: 4.
9. The player digs row 6, column 2. The square shows the mole. Moles: 2 of 2.
   The puzzle is solved with 4 empty digs.
