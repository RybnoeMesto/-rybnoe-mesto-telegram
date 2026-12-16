# Classic Canvas fishing prototype

This isolated prototype lives in `classic/` so it does not replace the existing Telegram game at the repository root.

## Run locally
Serve the repository with any static HTTP server (ES modules do not run reliably from `file://`). For example, from the repository root:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/classic/`.

## Fishing loop
1. Choose bait and depth in the HUD.
2. Tap the water or press **Забросить**.
3. Wait for the preliminary float movement. Do not strike yet.
4. When the float decisively submerges, press **Подсечь** during the active window.
5. Hold **Тянуть** to gain line progress. During a fish surge, release the button to let line tension fall.
6. At 100% progress the catch is added to the keepnet and its reward/XP are credited. At 100% tension the line breaks.
7. Confirm the result to fish again. State is saved in localStorage.

## Stage 2 tuning
- Preliminary signal: `preBiteDuration = 1.15s`.
- Active strike window: `biteWindow = 1.8s`.
- Calm pull tension: `tensionRise = 25` units/s; release relief: `tensionFall = 34` units/s.
- Surge adds up to `surgeTensionBonus = 48` units/s and cuts progress speed to `surgeProgressMultiplier = 0.28`.
- Surge length: `surgeDuration = 0.72s`; interval is strength-dependent.

## Regression tests
With Node.js supporting ES modules:
```bash
node --experimental-default-type=module --test classic/tests/fishing-stage2.test.js
```

The simulation is separate from Canvas and DOM rendering. No third-party dependencies or bundler are required.
