# Gears

## Goal

Put all gears of the tray on the empty pegs. Then turn the handle. Each mark must end at the top. Make the fewest wrong turns.

## Board

| Level  | Size            | Empty pegs | Gears in the tray | Marked gears  |
| ------ | --------------- | ---------- | ----------------- | ------------- |
| Easy   | 90 × 90 units   | 6          | 2                 | 2             |
| Medium | 100 × 100 units | 7          | 3                 | 3             |
| Hard   | 110 × 110 units | 9          | 4                 | 3, one with ↻ |

- The board has one handle gear, some marked gears and some empty pegs. They do not move to a different place.
- A gear has 8, 12 or 16 teeth. The board shows the number of teeth on each gear.
- Medium and hard: each gear of the tray has 8 or 12 teeth.
- The size of a gear agrees with its teeth. Its radius is 10 units for 8 teeth, 15 units for 12 teeth and 20 units for 16 teeth.
- The handle gear shows a handle.
- A marked gear shows its mark as a thick line from its centre to its edge. The mark points to an hour of a clock. 12 o'clock is the top.
- At the start, no mark is at 12 o'clock.
- Hard: one marked gear shows ↻. It must turn clockwise.
- The marked gears have numbers from 1. The pegs have letters from A. The numbers and the letters go from the top to the bottom. At the same height, they go from the left to the right.
- Each empty peg shows its letter. The board shows an empty peg on top of a gear that covers it.
- The selected item shows a thick outline. Only one item is selected at a time.
- After a turn, each marked gear shows ✓ when its mark is correct, and ✗ when it is not.
- At the start, no item is selected, and all gears of the tray are in the tray. The board shows "Correct marks: 0 of 2. Wrong turns: 0." with the number of marks of the puzzle.
- The status says "Select an empty peg. Then select a gear."
- Under the board, there is a key for each size of gear in the tray, from the smallest to the largest. Then there are "Undo" and "Turn handle".
- The key of a size shows its teeth and the number of gears of that size that are in the tray, for example "8" and "×2".

## Rules

- Select a peg, then the key of a gear. A gear of that size goes from the tray on the peg.
- A peg holds one gear at most.
- Two gears touch when the distance between their centres is exactly the sum of their two radii.
- Two gears overlap when that distance is less than the sum. A gear that overlaps a different gear does not fit, thus it cannot go on the peg.
- A gear that touches no gear can go on a peg.
- Select "Turn handle" when all gears of the tray are on the board. Some pegs stay empty.
- The handle gear turns one full turn clockwise.
- A gear that touches a gear that turns also turns, in the opposite direction.
- A gear turns (teeth of the handle gear ÷ its own teeth) times. The gears between it and the handle gear do not change this number.
  For example, when the handle gear has 12 teeth, a gear with 8 teeth turns 1½ times and a gear with 16 teeth turns ¾ of a turn.
- With 8, 12 and 16 teeth, each mark stops at a full hour.
- A gear with no path of gears that touch to the handle gear does not turn.
- When the gears tell one gear to turn in both directions, the gears are locked, and no gear turns. For example, this occurs when the handle gear and two other gears all touch each other.
- Only the gears with a path to the handle gear can lock it.
- After the turn, a mark is correct when it is at 12 o'clock. The mark of the gear with ↻ is correct only when that gear also turned clockwise.
- When all marks are correct, the puzzle is solved. When one mark or more is not correct, the turn is wrong.
- After a wrong turn, the marks stay where they are, with ✓ and ✗. The next change of a gear, or "Undo", puts all marks back to their start and clears the ✓ and ✗. Then the board shows for example "Correct marks: 0 of 2." again.
- Exactly one placement of all gears of the tray makes each mark correct. A swap of two gears with the same teeth gives the same placement.

## Controls

- An item is the handle gear, a marked gear or a peg.
- Mouse and touch: select a peg, then select the key of a gear. Select "Undo" to take back the last change of a gear. Select "Turn handle" to start the turn.
- A select of a gear on a peg selects its peg.
- Keyboard: the items are one Tab stop. Their order is the handle gear, the marked gears from 1, then the pegs from A.
- Keyboard: the right and down arrow keys move to the next item. The left and up arrow keys move to the item before it. At the first and the last item, the focus stays on the same item.
- Keyboard: the item with the focus is the selected item.
- Keyboard: the number keys put a gear on the peg with the focus. 1 is the first gear key, 2 is the second and 3 is the third.
- Keyboard: a held number key acts one time.
- The gear keys, "Undo" and "Turn handle" are buttons in the Tab order.

## Motion

- After "Turn handle", the handle gear turns one full turn in 2 seconds. All gears that turn start and stop at the same time as the handle gear.
- During the turn, the game ignores each gear key, "Undo" and "Turn handle". The correct marks and the wrong turns do not change until the turn stops.
- When the gears are locked, the board shows the result at once.
- When "reduce motion" is on, the board shows the result at once.
- When the browser cannot tell if "reduce motion" is on, the board shows the result at once.
- After the solve, the board shows the solve burst, as each other board does. When "reduce motion" is on, the board shows no burst.

## Screen reader

- The handle gear has a name, for example "Handle gear, 8 teeth".
- A marked gear has a name, for example "Marked gear 1, 12 teeth, mark at 8 o'clock". Hard: the name of the gear with ↻ also tells "must turn clockwise", for example "Marked gear 2, 16 teeth, must turn clockwise, mark at 6 o'clock".
- After a turn, the name of a marked gear also tells its direction, the new place of the mark and the result, for example "Marked gear 1, 12 teeth, turned clockwise, mark at 4 o'clock, not correct" or "Marked gear 2, 16 teeth, turned anticlockwise, mark at 12 o'clock, correct".
- After a turn, the name of a marked gear that did not turn is for example "Marked gear 1, 12 teeth, did not turn, mark at 8 o'clock, not correct".
- Hard: "must turn clockwise" stays in the name after a turn, for example "Marked gear 2, 16 teeth, must turn clockwise, turned anticlockwise, mark at 12 o'clock, not correct".
- A peg has a name, for example "Peg A, empty" or "Peg C, 8-tooth gear".
- The screen reader tells which item is selected.
- A gear key has a name, for example "8-tooth gear, 2 in the tray".
- After a gear goes on a peg, the status tells the peg and each gear that it touches, for example "The 8-tooth gear is on peg C. It touches marked gear 1 and marked gear 2."
- The status names the gears that touch in this order: the handle gear, the marked gears from 1, then the gears on the pegs from A, for example "It touches the handle gear, marked gear 2 and the 12-tooth gear on peg D."
- When the gear touches no gear, the status says for example "The 8-tooth gear is on peg B. It touches no gear."
- After a gear goes off the board, the status says for example "The 8-tooth gear is in the tray again."
- After "Undo", the status tells where the gear of that change is now, with the same texts. After an "Undo" of a replacement, it tells about the gear that is on the peg again.
- During the turn, the status does not change. It tells the result when the turn stops.
- After a wrong turn, the status says for example "The gears turned. Correct marks: 1 of 2. Wrong turns: 1."
- After a turn with locked gears, the status says for example "The gears are locked, thus no gear turned. Correct marks: 0 of 3. Wrong turns: 1."

## End

- After the solve, the game ignores each gear key, "Undo" and "Turn handle".
- The status says for example "The gears turned. All 2 marks are correct. You solved the puzzle with 1 wrong turn."

## Score

- Score: each wrong turn. 0 is a perfect solve.
- The board shows the correct marks and the wrong turns, for example "Correct marks: 1 of 2. Wrong turns: 1."

## Edge cases

- The key of the same size as the gear on the selected peg takes that gear off the board.
- The key of a different size on a peg with a gear replaces the gear. The first gear goes back to the tray. This is one change.
- A gear key with no gear of that size in the tray does nothing. The status says for example "No 12-tooth gear is in the tray. Take one off the board first."
- A gear key for a gear that does not fit does nothing. The status says for example "The 12-tooth gear does not fit on peg A. It overlaps marked gear 1." When it overlaps two or more gears, the status names the first one, in the order of "## Screen reader".
- For a replacement, the gear that is on the peg now does not count as a gear that overlaps.
- When there is no gear of that size in the tray and the gear also does not fit, the status tells that there is no gear in the tray.
- A gear key with no selected peg does nothing. The status says "Select a peg first." This is also true when the handle gear or a marked gear is selected.
- "Turn handle" before all gears are on the board does nothing and does not count. The status says for example "Put all gears on the board first. 1 gear is in the tray." or "Put all gears on the board first. 2 gears are in the tray."
- "Turn handle" with the same placement as the last wrong turn does nothing and does not count. The status says "Change a gear before the next turn."
- "Undo" takes back the last change of a gear: a put, a replacement or a take off, one at a time. After a wrong turn, one "Undo" puts the marks back to their start and takes back the last change.
- "Undo" with no change of a gear does nothing. The status says "There is no change to undo."
- A select of an item always works, also during the turn and after the solve. It changes no gear, no mark, no score and no status text.
- After a gear key, "Undo" and "Turn handle", the item stays selected.
- A second select of the selected item does nothing. The item stays selected.
- A change of a gear does not count. Only a wrong turn counts.
- A turn with locked gears is a wrong turn and counts.
- There is no hint.
- Restart puts all gears back in the tray, puts the marks back to their start, clears the selection and sets the wrong turns to 0. "Undo" cannot take back a change from before Restart.

## Puzzle data

- `handle` is the handle gear: `x`, `y` and `teeth`. `x` is the distance from the left edge of the board to the centre, and `y` is the distance from the top edge. Both are whole numbers of units.
- `marked` is the list of the marked gears, in the order of their numbers. Each one has `x`, `y`, `teeth` and `mark`: the hour of its mark at the start, from 1 to 11. Hard: one marked gear has `clockwise: true`.
- `pegs` is the list of the empty pegs, in the order of their letters. Each one has `x` and `y`.
- `tray` is the list of the teeth of each gear in the tray, from the smallest to the largest, for example `[8, 8, 12]`.
- The puzzle has no `answer` field. A search finds the correct placement of the gears.

The data check refuses a puzzle when:

- The number of pegs, of gears in the tray or of marked gears is not the number of its level.
- A gear does not have 8, 12 or 16 teeth, or the tray of a medium or a hard puzzle has a 16-tooth gear.
- `x` or `y` is not a whole number, or `mark` is not a whole number from 1 to 11.
- Hard does not have exactly one marked gear with `clockwise: true`, or an easy or a medium puzzle has one.
- The marked gears, the pegs or the gears of the tray are not in their order.
- The handle gear or a marked gear goes over the edge of the board.
- The largest gear of the tray goes over the edge of the board on a peg.
- Two of the handle gear and the marked gears touch or overlap.
- On a peg, the smallest gear of the tray overlaps the handle gear or a marked gear.
- Two pegs are less than 15 units apart.
- Two gears look as if they touch, but they do not. This is true when the distance between their centres is not the sum of their radii, but the difference is less than 2 units. The distance can be more or less than the sum.
  The check examines the handle gear, the marked gears and each size of the tray on each peg.
- A search finds no correct placement of the gears, or two or more correct placements.
- Too few placements turn all marked gears. Easy needs 2 or more, and medium and hard need 3 or more. The correct placement is one of them. Thus the player must find the directions too.
- Hard: without ↻, only one placement is correct. Thus the player needs the ↻.

## Puzzles

- `generator.ts` makes the puzzle of an ID, for example `gears-hard-1050`: the type, the level and a number. The number is the day number of a daily puzzle, or the number of a random puzzle.
- The same ID always gives the same puzzle, in each browser. Each day has one new puzzle for each level.
- The generator puts the handle gear on a random place. Then it adds the gears of the tray and the marked gears one at a time. Each new gear touches a gear that is on the board. This is the correct placement.
- It turns the marks back from 12 o'clock to their start.
- Then it adds the other pegs one at a time. It prefers a peg that gives a new placement that turns all marked gears. It refuses a peg that gives a second correct placement.
- After a fixed number of tries, it stops with an error.
- The number of puzzles of each level is large. Thus the generator has no rule against a puzzle that comes back. An easy puzzle can come back in 365 days.

## Example

The level is easy. The handle gear has 8 teeth. The tray has one 8-tooth gear and one 12-tooth gear.

| Item          | x   | y   | Teeth | Mark      |
| ------------- | --- | --- | ----- | --------- |
| Handle gear   | 65  | 55  | 8     |           |
| Marked gear 1 | 20  | 15  | 12    | 8 o'clock |
| Marked gear 2 | 22  | 54  | 16    | 6 o'clock |
| Peg A         | 45  | 15  |       |           |
| Peg B         | 60  | 15  |       |           |
| Peg C         | 40  | 30  |       |           |
| Peg D         | 65  | 30  |       |           |
| Peg E         | 50  | 75  |       |           |
| Peg F         | 65  | 75  |       |           |

Marked gear 1 turns 8 ÷ 12 = ⅔ of a turn, thus 8 hours. From 8 o'clock, only an anticlockwise turn ends at 12 o'clock.
Marked gear 2 turns 8 ÷ 16 = ½ of a turn, thus 6 hours. From 6 o'clock, each direction ends at 12 o'clock.

At the start, the board shows "Correct marks: 0 of 2. Wrong turns: 0."

1. The player selects peg A, then the 12-tooth gear. Nothing changes. The status says "The 12-tooth gear does not fit on peg A. It overlaps marked gear 1."
2. The player selects peg C, then the 8-tooth gear. The status says "The 8-tooth gear is on peg C. It touches marked gear 1 and marked gear 2."
3. The player selects "Turn handle". Nothing changes. The status says "Put all gears on the board first. 1 gear is in the tray."
4. The player selects peg E, then the 12-tooth gear. The status says "The 12-tooth gear is on peg E. It touches the handle gear and marked gear 2."
5. The player selects "Turn handle". This step is wrong. The handle gear turns clockwise, the gear on peg E turns anticlockwise, marked gear 2 turns clockwise, the gear on peg C turns anticlockwise and marked gear 1 turns clockwise.
   The mark of gear 1 goes from 8 o'clock to 4 o'clock and shows ✗. The mark of gear 2 goes to 12 o'clock and shows ✓.
   The status says "The gears turned. Correct marks: 1 of 2. Wrong turns: 1."
6. The player selects "Turn handle" again. Nothing changes. The status says "Change a gear before the next turn."
7. The player selects peg E, then the 12-tooth gear. The gear goes off the board. The marks go back to 8 o'clock and 6 o'clock, and the ✓ and ✗ clear. The status says "The 12-tooth gear is in the tray again."
8. The player selects peg D, then the 12-tooth gear. The status says "The 12-tooth gear is on peg D. It touches the handle gear and the 8-tooth gear on peg C."
9. The player selects "Turn handle". The gear on peg D turns anticlockwise, the gear on peg C turns clockwise, and the two marked gears turn anticlockwise. Both marks go to 12 o'clock.
   The status says "The gears turned. All 2 marks are correct. You solved the puzzle with 1 wrong turn."

11 placements fit on this board. Two of them turn both marked gears: the placement of step 5 and the correct placement of step 9.
