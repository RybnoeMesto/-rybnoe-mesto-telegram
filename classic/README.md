# Classic Canvas fishing prototype

This isolated prototype lives in `classic/` so it does not replace the existing Telegram game at the repository root.

## Run locally
Serve the repository with any static HTTP server (ES modules do not run reliably from `file://`). For example, from the repository root:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/classic/`. On GitHub Pages, open `/classic/` after the branch is merged/deployed.

## Fishing loop
1. Choose bait and depth in the HUD.
2. Tap/click the water to cast.
3. Wait for the bite alert, then tap **Подсечь** or press Space before the bite window closes.
4. Hold the **Тянуть** button to gain progress; release it to reduce line tension while the fish recovers a little.
5. At 100% progress the catch is added to the keepnet and its reward/XP are credited. At 100% tension the line breaks.
6. Confirm the result to fish again. State is saved in localStorage.

The simulation is kept separate from Canvas and DOM rendering. No third-party dependencies or bundler are required.
