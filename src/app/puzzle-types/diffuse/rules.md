# Diffuse

## Goal

Put the drops of colour on the board. Then spread them. Each marked hexagon must end in the colour of its mark. Make the fewest wrong spreads.

## Board

| Level  | Size  | Walls | Marks | Drops                    |
| ------ | ----- | ----- | ----- | ------------------------ |
| Easy   | 5 × 5 | 3     | 3     | 1 red and 1 blue         |
| Medium | 6 × 6 | 4     | 4     | 1 red and 1 blue         |
| Hard   | 7 × 7 | 5     | 5     | 2 red and 1 blue, 1 late |

- The board has rows of hexagons. Each row has the same number of hexagons as the board has rows.
- The rows have numbers from 1, from the top. The hexagons of a row have numbers from 1, from the left.
- Rows 2, 4 and 6 are half a hexagon to the right of the rows above and below them.
- A hexagon is empty, a wall, or a hexagon with a mark.
- A mark has the colour red, blue or purple. It tells the colour that its hexagon must have at the end.
- Each puzzle has at least 1 red mark, 1 blue mark and 1 purple mark. Thus easy has exactly one mark of each colour.
- Each colour has its own symbol, so colour is not the only signal:

| Colour | Symbol |
| ------ | ------ |
| Red    | ●      |
| Blue   | ■      |
| Purple | ◆      |

- A mark shows the symbol of its colour as a small outline in its hexagon.
- A hexagon with a colour has the fill of its colour and the symbol of its colour.
- The selected hexagon shows a thick outline. Only one hexagon is selected at a time.
- A drop shows the symbol of its colour with a thick ring.
- A wall has a pattern of fine lines.
- After a spread, each mark shows ✓ when its hexagon has the colour of the mark, and ✗ when it does not.
- Hard: one drop is late. The puzzle tells which drop. The key of the late drop and the late drop on the board show "+1".
- Hard: each red drop shows its number, 1 or 2, on the board and on its key. Easy and medium have one red drop, so it shows no number.
- At the start, no hexagon has a colour, no hexagon is selected, and no drop is on the board. The board shows "Turn: 0. Wrong spreads: 0."
- The status says "Select a hexagon. Then select a drop."
- Under the board, there is a key for each drop, then "Undo" and "Spread". Easy and medium have "Red drop" and "Blue drop".
  Hard has "Red drop 1", "Red drop 2" and "Blue drop".

## Rules

- Select an empty hexagon with no mark, then the key of a drop. The drop goes on that hexagon.
- A drop that is already on the board moves to the new hexagon.
- Select "Spread" when all drops are on the board.
- A spread has turns. At turn 0, only the hexagons of the drops have a colour: the colour of the drop.
- Hard: the late drop has its colour from turn 0, thus no other colour can take its hexagon. It spreads only from turn 2.
- A red or a blue hexagon spreads. A purple hexagon does not spread.
- At each next turn, each empty hexagon takes a colour from the hexagons next to it that spread.
- All hexagons take their colours at the same time:
  - red, when only red hexagons are next to it,
  - blue, when only blue hexagons are next to it,
  - purple, when red and blue hexagons are next to it.
- A hexagon has 6 hexagons next to it, or fewer at the edge of the board.
- In row r, hexagon h is next to hexagons h − 1 and h + 1 of the same row.
- Odd rows: hexagon h is also next to hexagons h − 1 and h of the rows above and below.
- Even rows: hexagon h is also next to hexagons h and h + 1 of the rows above and below.
- A wall never takes a colour, and colour does not go through a wall.
- A hexagon with a colour never changes its colour again.
- The spread stops when a turn can change no hexagon. The last turn of the spread is the last turn that changed a hexagon. Then the game checks the marks.
- When no turn changes a hexagon, the last turn is turn 0.
- Hard: the spread does not stop at turn 1, because the late drop starts at turn 2.
- When each marked hexagon has the colour of its mark, the puzzle is solved.
- When a marked hexagon has a different colour or no colour, the spread is wrong.
- A hexagon with no mark can end in any colour, or with no colour.
- After a wrong spread, the colours and the ✓ and ✗ of the marks stay. The next change of a drop, or "Undo", clears them. Then the board shows "Turn: 0." again.
- Exactly one placement of the drops makes each marked hexagon end in the colour of its mark.
- A swap of two red drops that are both not late gives the same placement.

## Controls

- Mouse and touch: select a hexagon, then select the key of a drop. Select "Undo" to take back the last change of a drop. Select "Spread" to start the spread.
- Keyboard: the hexagons are one Tab stop. The left and right arrow keys move along a row. The up and down arrow keys move to the hexagon with the same number in the row above or below. At the edge of the board, the focus stays on the same hexagon.
- Keyboard: the hexagon with the focus is the selected hexagon.
- Keyboard: the number keys put a drop on the hexagon with the focus. 1 is the first drop key, 2 is the second and 3 is the third.
- Keyboard: a held number key acts one time.
- The drop keys, "Undo" and "Spread" are buttons in the Tab order.
- The focus can go to each hexagon, also to a wall and to a marked hexagon.

## Motion

- After "Spread", the board shows one turn each 300 ms, from turn 1 to the last turn. The board shows the number of the turn, for example "Turn: 3."
- During the spread, the game ignores each drop key, "Undo" and "Spread".
- When "reduce motion" is on, the board shows the last turn at once.
- When the browser cannot tell if "reduce motion" is on, the board shows the last turn at once.
- After the solve, the board shows the solve burst, as each other board does. When "reduce motion" is on, the board shows no burst.

## Screen reader

- Each hexagon has a name, for example "Row 2, hexagon 3, empty", "Row 2, hexagon 3, wall", "Row 2, hexagon 3, mark: purple, empty" or "Row 2, hexagon 3, red drop".
- The screen reader tells which hexagon is selected.
- Hard: the name of a drop tells its key, for example "Row 2, hexagon 3, red drop 2, late".
- After a spread, the name tells the colour too, for example "Row 2, hexagon 3, mark: purple, blue, does not match".
- After a spread, the name of a mark with no colour is for example "Row 2, hexagon 3, mark: purple, no colour, does not match".
- After a drop goes on the board, the status says for example "The red drop is on row 2, hexagon 3."
- After a drop key takes a drop off the board, the status says for example "The red drop is off the board."
- After "Undo", the status tells where the drop of that change is now, with the same texts.
- Hard: each status text uses the names of the keys, for example "Red drop 2 is on row 2, hexagon 3.", "This hexagon has red drop 1." and "Put red drop 1 on the board first." The blue drop is "The blue drop", as on easy and medium.
- During the spread, the status does not change. It tells the result when the spread stops.
- After a wrong spread, the status says for example "The spread stopped at turn 5. 2 of 3 marks match. Wrong spreads: 1."

## End

- After the solve, the game ignores each drop key, "Undo" and "Spread".
- The status says for example "The spread stopped at turn 5. All 3 marks match. You solved the puzzle with 1 wrong spread."

## Score

- Score: each wrong spread. 0 is a perfect solve.
- The board shows the turn and the wrong spreads, for example "Turn: 5. Wrong spreads: 1."

## Edge cases

- A hexagon holds one drop at most.
- A drop key on a hexagon with a different drop does nothing and does not count. The status says for example "This hexagon has the blue drop."
- A drop key on the hexagon of the same drop takes the drop off the board.
- A select of a hexagon always works, also during the spread and after the solve. It changes no drop, no colour, no score and no status text.
- After a drop key, the hexagon stays selected.
- After "Undo" and after "Spread", the hexagon stays selected.
- A second select of the selected hexagon does nothing. The hexagon stays selected.
- A drop key on a wall does nothing. The status says "A drop cannot go on a wall."
- A drop key on a marked hexagon does nothing. The status says "A drop cannot go on a mark."
- A drop key with no selected hexagon does nothing. The status says "Select a hexagon first."
- "Spread" before all drops are on the board does nothing and does not count. The status says for example "Put the blue drop on the board first." When two or more drops are not on the board, the status names the first one in the order of the keys.
- "Undo" takes back the last put, move or take off of a drop, one at a time. After a wrong spread, one "Undo" clears the colours and takes back the last change.
- "Undo" with no change of a drop does nothing. The status says "There is no change to undo."
- "Spread" with the same placement as the last wrong spread does nothing and does not count. The status says "Change a drop before the next spread."
- A change of a drop does not count. Only a wrong spread counts.
- A spread that changes no hexagon is a wrong spread and counts. The status says for example "The spread stopped at turn 0. 0 of 3 marks match. Wrong spreads: 1."
- There is no hint.
- Restart takes all drops off the board, clears the colours and the selection, and sets the turn and the wrong spreads to 0. "Undo" cannot take back a change from before Restart.

## Puzzle data

`cells` has one string for each row. Each string has one character for each hexagon:

| Character | Hexagon             |
| --------- | ------------------- |
| `.`       | Empty, with no mark |
| `#`       | A wall              |
| `r`       | A red mark          |
| `b`       | A blue mark         |
| `p`       | A purple mark       |

Hard has `late`: the late drop. Its value is `"red1"`, `"red2"` or `"blue"`. Easy and medium do not have `late`.

The puzzle has no `answer` field. A search finds the correct placement of the drops.

The data check refuses a puzzle when:

- `cells` does not have the rows of its level, or a row does not have one character for each hexagon.
- `cells` has a character that is not in the table.
- `cells` does not have the walls and the marks of its level.
- `cells` does not have at least 1 red mark, 1 blue mark and 1 purple mark.
- A hard puzzle has no `late`, or `late` is not `"red1"`, `"red2"` or `"blue"`. An easy or a medium puzzle has `late`.
- A search finds no correct placement of the drops.
- A search finds two or more correct placements of the drops.

## Puzzles

- `generator.ts` makes the puzzle of an ID, for example `diffuse-hard-1049`: the type, the level and a number. The number is the day number of a daily puzzle, or the number of a random puzzle.
- The same ID always gives the same puzzle, in each browser. Each day has one new puzzle for each level.
- The generator puts the walls on random hexagons, and the drops on random empty hexagons. Hard: it selects a random late drop. Then it spreads the drops.
- It puts the marks on hexagons with a colour, but not on the hexagons of the drops. It keeps marks that let exactly one placement of the drops match, with at least one mark of each colour.
- When no choice of marks gives exactly one correct placement, it tries again with new drops on the same walls. Thus it can keep the spread of each placement from the first try. After a fixed number of tries, it makes new walls.
- The number of puzzles of each level is very large. Thus the generator has no rule against a puzzle that comes back. An easy puzzle can come back in 365 days, but this is rare.

## Example

The level is easy. The walls are row 1, hexagon 5, row 4, hexagon 4 and row 5, hexagon 5.
The marks are row 1, hexagon 3 (red), row 2, hexagon 3 (blue) and row 4, hexagon 1 (purple).

```text
Row 1:  .  .  r  .  #
Row 2:    .  .  b  .  .
Row 3:  .  .  .  .  .
Row 4:    p  .  .  #  .
Row 5:  .  .  .  .  #
```

As puzzle data: `"cells": ["..r.#", "..b..", ".....", "p..#.", "....#"]`.

At the start, the board shows "Turn: 0. Wrong spreads: 0."
In the boards below, `R` is the red drop and `B` is the blue drop. `r`, `b` and `p` are red, blue and purple hexagons.

1. The player selects row 1, hexagon 2, then "Red drop". The status says "The red drop is on row 1, hexagon 2."
2. The player selects row 4, hexagon 4, then "Blue drop". Nothing changes. The status says "A drop cannot go on a wall."
3. The player selects row 2, hexagon 4, then "Blue drop". The status says "The blue drop is on row 2, hexagon 4."
4. The player selects "Spread". This step is wrong. Turn 4 is the last turn:

   ```text
   Row 1:  r  R  r  b  #
   Row 2:    r  r  b  B  b
   Row 3:  r  r  p  b  b
   Row 4:    r  p  b  #  b
   Row 5:  r  p  b  b  #
   ```

   The red mark and the blue mark show ✓. Row 4, hexagon 1 is red, but its mark is purple, thus it shows ✗.
   The status says "The spread stopped at turn 4. 2 of 3 marks match. Wrong spreads: 1." The board shows "Turn: 4. Wrong spreads: 1."

5. The player selects "Spread" again. Nothing changes. The status says "Change a drop before the next spread."
6. The player selects row 3, hexagon 4, then "Blue drop". The blue drop moves there. The colours and the ✓ and ✗ clear. The board shows "Turn: 0. Wrong spreads: 1."
7. The player selects "Spread". Turn 1 and turn 4, the last turn:

   ```text
   Turn 1:                      Turn 4:
   Row 1:  r  R  r  .  #        Row 1:  r  R  r  p  #
   Row 2:    r  r  b  b  .      Row 2:    r  r  b  b  b
   Row 3:  .  .  b  B  b        Row 3:  r  p  b  B  b
   Row 4:    .  .  b  #  .      Row 4:    p  b  b  #  b
   Row 5:  .  .  .  .  #        Row 5:  b  b  b  b  #
   ```

   At turn 2, row 1, hexagon 4 turns purple. It is next to the red row 1, hexagon 3 and the blue row 2, hexagons 3 and 4.
   At turn 3, row 4, hexagon 1 turns purple. It is next to the red row 3, hexagon 1 and the blue row 4, hexagon 2.
   All 3 marks show ✓. The status says "The spread stopped at turn 4. All 3 marks match. You solved the puzzle with 1 wrong spread."

No other placement of the two drops makes all 3 marks match.
