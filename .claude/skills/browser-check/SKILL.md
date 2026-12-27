---
name: browser-check
description: How to check Skardela in Chrome with the Chrome DevTools MCP tools. Gives the start steps, the limits of the tools, and the checks for phone width, themes, contrast themes, "reduce motion", the keyboard and the console. Use before you open a Skardela page in a browser.
user-invocable: false
---

# Check a page in the browser

Use the Chrome DevTools MCP tools, for example `new_page`, `take_snapshot`, `click`, `press_key`, `emulate` and `evaluate_script`. If these tools are not available, stop and write this in your report.

## Start

1. If the tools need a `ToolSearch` call, load all the tools that you need in one call.
2. Open the page with `new_page`. Set `isolatedContext` to a name, for example `check-tilt`. The page then has its own saved data. Thus the checks do not change the theme, the stats or the solves of the author.
3. Before you select OK on the analytics notice, run this script with `evaluate_script`: `() => localStorage.setItem("umami.disabled", "1")`. Then the analytics does not count the local checks as visits.
4. Select OK on the analytics notice.

## Limits of the tools

- `emulate` replaces all its earlier settings. Give all the settings in each call, for example the viewport and the contrast theme.
- A change to or from a `mobile` viewport loads the page again, and the game starts again. Set the viewport before you play.
- `take_screenshot` with `fullPage` or `uid` turns off the contrast theme. In a contrast theme, take a screenshot of the viewport only.
- Do not use `filePath`. The tools refuse a path outside the project, and a file in the project is a mistake. The result of the tool has the image.
- `list_console_messages` shows only the messages after the last page load. Use it before you open a different page.
- A `uid` is correct only until the page changes. After a change, take a new snapshot.

## Work with few calls

- Measure many items with one script, not with one script for each item.
- Use a script or `take_snapshot` for a text, a name, a size or a colour. Take a screenshot only when you must see the look.
- Use `click` and `press_key` when the check is about the mouse or the keyboard. For a different check, a script can select a control with `element.click()`.

## Checks

The prompt or the agent file tells which checks to do.

### Phone width

1. Set the viewport to `320x640x2,mobile,touch`. On a puzzle page, use the hard level, because its board is the largest.
2. Take a screenshot. No text is cut, and no item is on top of a different item.
3. Run `() => [window.innerWidth, document.documentElement.scrollWidth <= document.documentElement.clientWidth]`. The result must be `[320, true]`.
4. Measure the controls of the board, or the controls that changed. Each control is 24 × 24 px or more.
5. Set the viewport back to `1280x800x1`.

### Dark theme

Select the dark theme with the theme switcher. Take a screenshot. The text, the edges of the controls and the focus ring must be easy to see. Then select the light theme again.

### Contrast themes

In a contrast theme, for example Windows High Contrast, the browser removes gradients, shadows and most fills. An item can then disappear.

1. Use `emulate` with `viewport: "1280x800x1"`, `forcedColors: "active"` and `colorScheme: "dark"`. Take a screenshot.
2. Do the same with `colorScheme: "light"`.
3. Compare each screenshot with the normal look. Each item, symbol, pattern, button edge, selected state and focus ring must show. Look at the board and at the rules key.
4. Play until each state shows one time, for example a selected square, a wrong move and the solve.
5. Turn off the contrast theme.

### Reduce motion

Use `emulate` with `prefersReducedMotion: "reduce"`. Do an action that has an animation. The end of the animation shows at once. After a solve, there is no burst.

### Keyboard

Use only Tab, Shift+Tab, Enter, Space, the arrow keys and the keys in `rules.md`. The focus moves in a logical order. The control with the focus shows a visible ring. Each action works. Take a screenshot to make sure that the ring shows.

### Console

Use `list_console_messages` with `types: ["error", "warn", "issue"]`. Write each message in the report.

## End

Turn off the emulation, but keep the viewport at `1280x800x1`. Do not close the browser. The author can then look at the page.
