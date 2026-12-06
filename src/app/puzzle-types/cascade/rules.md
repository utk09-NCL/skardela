# Cascade

## Goal

Set the switches, then drop the balls one at a time. Each ball must land in its bin. Make the fewest wrong runs.

## Board

| Level  | Rows of switches | Switches | Balls | Bins | Locked switches |
| ------ | ---------------- | -------- | ----- | ---- | --------------- |
| Easy   | 3                | 6        | 2     | 4    | 1 to 2          |
| Medium | 4                | 10       | 3     | 5    | 1 to 2          |
| Hard   | 5                | 15       | 4     | 6    | 1 to 2          |

- The switches make a triangle. Row 1 has 1 switch, and each row has one switch more than the row above it.
- The rows have numbers from 1, from the top. The switches of a row have numbers from 1, from the left.
- Each switch points left (↙) or right (↘).
- Under the last row, there is one bin more than the switches of the last row. The bins have numbers from 1, from the left.
- Each ball has its own bin. That bin shows the ball: "1st", "2nd", "3rd" or "4th". Two balls never have the same bin. Each other bin shows no text.
- A locked switch shows a lock. It points left or right, as the puzzle gives.
- A ball shows its number. Thus the arrows, the lock, the numbers and the bin texts show the board, and colour is not the only signal.
- At the start, each switch that is not locked points right. No ball is in a bin.
- At the start, the board shows "Ball: 1 of 2. Wrong runs: 0." with the balls of the level. The status says "Set the switches. Then drop ball 1."
- Under the board, there are two buttons: "Drop ball" and "Reset switches".

## Rules

- Before the first drop of a run, select a switch to turn it to the other side. A locked switch does not turn.
- Select "Drop ball" to drop the next ball. The balls drop one at a time, in the order 1, 2, 3, 4.
- Each ball starts at the switch of row 1. It passes one switch in each row.
- A ball at a switch that points left goes to the switch below on the left: from row r, switch s to row r + 1, switch s.
- A ball at a switch that points right goes to the switch below on the right: from row r, switch s to row r + 1, switch s + 1.
- After the last row, a ball from switch s lands in bin s when the switch points left, and in bin s + 1 when it points right.
- A switch that is not locked flips to the other side after each ball passes it. A locked switch never flips.
- A run is the drops from one setting of the switches. The first drop starts a run. During a run, the player cannot turn a switch.
- A ball that lands in its bin stays there. When it is the last ball, the puzzle is solved.
- A ball that lands in a different bin ends the run. This is a wrong run.
- After a wrong run, the balls leave the bins, and each switch goes back to its side at the start of the run. The player can then change the switches and start a new run.
- "Reset switches" turns each switch that is not locked to the right. It works only before the first drop of a run.
- The game checks each ball when it lands. The player does not select "Check".
- Each setting that lands each ball in its bin is correct.
- All correct settings send each ball the same way at each switch that it passes. A switch that no ball passes can point either way.

## Controls

- Mouse and touch: select a switch to turn it. Select "Drop ball" to drop the next ball, and "Reset switches" to turn the switches to the right.
- Keyboard: the switches are one Tab stop. The left and right arrow keys move along a row. The down arrow key moves to the switch with the same number in the row below. The up arrow key moves to the switch with the same number in the row above, or to the last switch of the row above when that row has no such switch. At the edge of the triangle, the focus stays on the same switch.
- Keyboard: Enter or Space turns the switch with the focus. "Drop ball" and "Reset switches" are buttons in the Tab order.
- The focus can go to each switch, also to a locked switch.

## Motion

- After "Drop ball", the ball falls one row each 150 ms, along its path. A switch flips when the ball leaves it. Then the ball lands in a bin.
- During the fall, the game ignores a select of a switch, "Drop ball" and "Reset switches".
- When "reduce motion" is on, the ball lands at once, and the switches show their new sides at once.
- When the browser cannot tell if "reduce motion" is on, the ball lands at once, with no fall.
- After a ball lands, a line shows its path. The line stays until the next drop, the next turn of a switch or "Reset switches".
- After the solve, the board shows the solve burst, as each other board does. When "reduce motion" is on, the board shows no burst.

## Screen reader

- Each switch has a name, for example "Row 2, switch 1, points left" or "Row 2, switch 1, points right, locked".
- The bins are a list with the name "Bins". Each bin has a name, for example "Bin 2, for ball 1", "Bin 2, for ball 1, ball 1 is in it" or "Bin 1, no ball".
- After a turn, the status says for example "Row 2, switch 2 points right."
- After a ball lands in its bin, the status says for example "Ball 1 landed in bin 2, its bin. Drop ball 2."
- After a wrong ball, the status says for example "Ball 2 landed in bin 3. Its bin is bin 4. The run ends. Wrong runs: 1."
- After "Reset switches", the status says "Each switch that is not locked points right."
- During the fall, the status does not change. It tells the result when the ball lands.
- A text of a select that did nothing, for example "This switch is locked.", also stays until the ball lands.
- During the fall, the board shows the ball that falls, for example "Ball: 1 of 2." The number changes when the ball lands.

## End

- After the solve, the game ignores each select of a switch, "Drop ball" and "Reset switches".
- The status says for example "Ball 2 landed in bin 4, its bin. You solved the puzzle with 1 wrong run."
- After the solve, the board shows "Ball: 2 of 2." with the balls of the level.

## Score

- Score: each wrong run. 0 is a perfect solve.
- The board shows the next ball and the wrong runs, for example "Ball: 2 of 3. Wrong runs: 1."

## Edge cases

- A select on a locked switch does nothing and does not count. The status says "This switch is locked." This is also true during a run.
- During a run, a select on a switch that is not locked does nothing and does not count. The status says for example "The switches are fixed until the run ends. Drop ball 2."
- During a run, "Reset switches" does nothing and does not count. The status says the same text.
- Before a run, "Reset switches" does nothing when each switch that is not locked already points right.
- A turn of a switch does not count. Two turns of the same switch put it back to its first side.
- A wrong run counts one time, also when it ends at ball 1.
- A new run with the setting of a wrong run is permitted. It counts again when it is wrong.
- A run ends only when a ball lands in a different bin, or with the solve.
- There is no undo and no hint.
- Restart puts each switch back to its side at the start, removes the balls and the path line, and sets the wrong runs to 0.

## Puzzle data

`switches` has one string for each row. Row r has r characters, one for each switch:

| Character | Switch                            |
| --------- | --------------------------------- |
| `.`       | A switch that is not locked       |
| `<`       | A locked switch that points left  |
| `>`       | A locked switch that points right |

`bins` is one string with one character for each bin:

| Character          | Bin                                 |
| ------------------ | ----------------------------------- |
| `.`                | No ball must land in this bin       |
| `1`, `2`, `3`, `4` | The ball that must land in this bin |

The puzzle has no `answer` field. A search finds the correct settings.

The data check refuses a puzzle when:

- `switches` does not have the rows of its level, or row r does not have r characters.
- `switches` has a character that is not in the table.
- The puzzle does not have 1 or 2 locked switches.
- `bins` does not have one character more than the rows of its level, or it has a character that is not in the table.
- The ball numbers in `bins` are not 1 to the balls of the level, with each number one time.
- A search finds no correct setting.
- A search finds two correct settings that send a ball a different way at a switch.
- The start setting is correct: each switch that is not locked points right, and each ball lands in its bin.

## Puzzles

- `generator.ts` makes the puzzle of an ID, for example `cascade-hard-1049`: the type, the level and a number. The number is the day number of a daily puzzle, or the number of a random puzzle.
- The same ID always gives the same puzzle, in each browser. Each day has one new puzzle for each level.
- A puzzle is its locked switches and its bins. Easy has 264 puzzles that pass the data checks, medium has 2,351 and hard has 19,648.
- Easy and medium: from 16 November 2026, the first day of the daily schedules in `src/app/daily.ts`, the daily puzzles go through all puzzles of the level that pass the data checks, in one fixed random order. The order is the same in each browser. After the last puzzle of the order, the order starts again.
- Thus a daily easy puzzle comes back only after 264 days, and a daily medium puzzle only after 2,351 days.
- Hard, each random puzzle, and each daily puzzle before 16 November 2026: the generator makes a random puzzle from the seed of the ID. It locks 1 or 2 random switches, each to a random side, and gives each other switch a random side. Then it drops the balls. The bins where they land are the bins of the puzzle. When two balls land in the same bin, it tries again. It keeps the first puzzle that passes the data checks.
- The random hard puzzles are not equally likely, thus some come back soon. From 16 November 2026, a hard daily puzzle does not have the locked switches and the bins of a hard daily puzzle of the last 365 days. The generator keeps the first random puzzle that passes the data checks and this rule.
- A random puzzle and a daily puzzle before 16 November 2026 do not obey the 365-day rule.

## Example

The level is easy. The switch at row 2, switch 1 is locked and points right. Ball 1 must land in bin 2, and ball 2 in bin 4.

```text
Row 1:          .
Row 2:       >     .
Row 3:    .     .     .
Bins:   .     1     .     2
```

As puzzle data: `"switches": [".", ">.", "..."]` and `"bins": ".1.2"`.

At the start, each switch that is not locked points right. The board shows "Ball: 1 of 2. Wrong runs: 0."
The start setting is not correct: ball 1 goes right three times and lands in bin 4.

1. The player selects row 2, switch 1. Nothing changes. The status says "This switch is locked."
2. The player turns row 1, switch 1, row 2, switch 2 and row 3, switch 2 to the left.
3. The player drops ball 1. It goes left at row 1, switch 1, right at the locked row 2, switch 1, and left at row 3, switch 2.
   It lands in bin 2, its bin. Row 1, switch 1 and row 3, switch 2 flip to the right. The status says "Ball 1 landed in bin 2, its bin. Drop ball 2."
   The board shows "Ball: 2 of 2. Wrong runs: 0."
4. The player selects row 3, switch 3. Nothing changes. The status says "The switches are fixed until the run ends. Drop ball 2."
5. The player drops ball 2. This step is wrong. Ball 2 goes right at row 1, switch 1, left at row 2, switch 2, and right at row 3, switch 2.
   It lands in bin 3. The status says "Ball 2 landed in bin 3. Its bin is bin 4. The run ends. Wrong runs: 1."
   The balls leave the bins. Each switch goes back to its side after step 2. The board shows "Ball: 1 of 2. Wrong runs: 1."
6. The player turns row 2, switch 2 to the right.
7. The player drops ball 1. It takes the same path as in step 3 and lands in bin 2, its bin.
8. The player drops ball 2. It goes right at row 1, switch 1, right at row 2, switch 2, and right at row 3, switch 3.
   It lands in bin 4, its bin. The puzzle is solved with 1 wrong run.

No ball passes row 3, switch 1. Thus it can point either way, and the puzzle has two correct settings with the same paths.
