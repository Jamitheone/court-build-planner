# Court Build Planner

A free, offline, installable web app (PWA) that plans NBA 2K27 badge and takeover
unlocks from your MyPlayer attributes. Type your attribute ratings and it shows
what you have unlocked, the closest locked unlocks with the exact point raises
needed, and which attribute to buy next.

**Live:** https://jamitheone.github.io/court-build-planner/

Fan-made and unofficial. Not affiliated with, endorsed by, or sponsored by 2K
Games or Take-Two Interactive. Gate data is community-sourced and may change with
game patches. Everything stays on your device: no account, no network, no tracking.

## Run / verify
- `node test.js` — logic oracle (gates match the research facts).
- `python3 oracle.py` — headless-Chrome check (renders, service worker active, offline reload). Needs playwright.

Install it: open the live URL on a phone and "Add to Home Screen", or install from the desktop browser's address-bar install icon.

MIT licensed.
