# Claude Code — project instructions

## Project
"Рыбное место" is an original mobile-first fishing game delivered as a Telegram Mini App / web app. Work in the existing repository; do not recreate the project or replace its architecture without an approved plan.

## Non-negotiable collaboration rules
- Never commit directly to `main`, force-push, or merge your own pull request.
- Work only on the task branch assigned to your cloud session. Keep each task focused and open a pull request into `main`.
- Before editing, inspect the relevant code, current tests, and recent history. Avoid unrelated refactors and avoid overwriting concurrent work.
- Do not change deployment settings, secrets, bot tokens, webhook configuration, or Vercel/GitHub Pages configuration unless the task explicitly asks for it.
- Do not claim a deployment or Telegram runtime check succeeded unless you actually verified it. Unit tests passing do not prove the game works visually on a phone.
- Never add credentials, tokens, private user data, or secrets to source control.

## Product and gameplay constraints
- Preserve the existing mobile-first full-screen experience and current orientation behavior. Do not add a "rotate phone" overlay.
- Preserve the fishing rod's established position on the RIGHT side, bending LEFT. Do not reposition or redesign it unless the task explicitly requests that.
- Reeling uses ONE horizontal gauge only, with a green → yellow → red gradient and a fish marker. Do not add separate progress and tension gauges.
- Keep cast animation compact: the rod makes a short forward swing and returns; it must not stretch.
- The fishing line starts at the rod tip and follows a direct, controlled path from the bite point toward shore. Avoid chaotic lateral movement.
- Keep the fishing scene naturalistic. Do not add cartoon effects, unnecessary text overlays, glow, mist, or decorative clutter.
- Preserve each location's own background and fish roster across reloads and location changes.
- Keep save compatibility. When changing saved data, provide a migration that preserves existing player progress and add regression tests.
- Gear and bait should have real gameplay effects, not just display-only statistics.

## Engineering expectations
- Read the existing implementation before changing it; prefer small, testable changes.
- Keep game logic separate from presentation where the current architecture allows.
- Handle touch and pointer input for mobile use; avoid interactions that require hover.
- Avoid introducing dependencies unless necessary and justified.
- Add or update automated tests for every gameplay, progression, inventory, or save-system change.
- Run the repository's existing CI-equivalent checks before opening the PR. Inspect CI workflow files to determine the canonical commands; do not invent a passing result.
- In the PR description, state: what changed, files touched, tests/commands run and their actual results, known limitations, and whether any visual/mobile verification was performed.
- Do not merge the PR. Leave review and merge to the project maintainer.

## Scope coordination
- If a task overlaps with files or systems being changed by another active task, stop and report the conflict rather than making competing edits.
- Do not expand a narrow task into a broad rewrite. Propose larger architectural changes separately and wait for approval.
- The game may take inspiration from broad fishing-game genre conventions, but all code, artwork, UI assets, text, names, and level content must be original. Do not copy proprietary assets or source code from other games.

## First action in a new task
Summarize the current implementation relevant to the request, identify the smallest safe change, then implement it with tests. If requirements are ambiguous or conflict with these constraints, ask before changing behavior.
