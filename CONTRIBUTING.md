# Contributing to QuestLint

Keep the validator usable offline and dependency-free. When updating a validation rule, add a small synthetic fixture or test. If a change affects visible messages, update both languages in `app.js`. Use sample quest data in reports and patches.

## Checks before submitting a change

- Run `node --test` with Node.js 22 or newer.
- Open `index.html` directly. Load the working sample and check for two quests, zero errors, zero warnings, and three passed checks.
- Use the file picker and drop zone with `examples/invalid-quests.json`. Both should yield six errors. Check that an error location focuses the corresponding editor position.
- Paste `{"quests":[]}` and check for a warning. Paste malformed JSON and check its syntax location. Verify that editing invalidates the current report.
- Switch to Turkish and export both report formats. Check messages, paths, and positions in both downloads.
- Check the layout at a narrow viewport and navigate the controls with the keyboard.

Once the repository is public, use its issue tracker for bug reports and feature requests. Include the QuestLint version, browser, and a minimal example. Use the [security policy](SECURITY.md) for vulnerabilities.
