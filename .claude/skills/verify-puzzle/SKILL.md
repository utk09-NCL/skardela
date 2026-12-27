---
name: verify-puzzle
description: Play a new puzzle type in Chrome. The browser checker agent compares the board with rules.md and reports the problems. It does not change files.
argument-hint: "[type] [url]"
disable-model-invocation: true
---

# Check a puzzle type in a browser

Arguments: $ARGUMENTS

The first argument is the puzzle type name. The second argument is the URL of the dev server. The URL is optional. If there is no type name, ask the author for it.

## Step 1: Get the URL of the dev server

1. If the author gave a URL, use it.
2. If not, find out if the dev server runs: `curl -s -o /dev/null -w "%{http_code}" http://localhost:5173`. The result `200` tells that it runs. Use this URL.
3. If it does not run, run `npm run dev` in the background. Read the local URL from its output, for example `http://localhost:5173`.

## Step 2: Start the browser checker

1. Start the `puzzle-browser-checker` agent. Give it the type name and the URL.
2. Wait for its report.
3. Show the author the table and the observations from the report.

## Step 3: Tell the next step

- If each check has the result "Pass", tell the author that the browser check is complete. Then tell the next steps: `/review-code` for a senior review of the full puzzle type, and `/open-pr` for the pull request.
- If a check has the result "Fail", tell the author to run `/review-puzzle <type>`. The reviewer gets the findings from this conversation.
- Do not fix the problems yourself.
- If you started the dev server, ask the author if you must stop it.
