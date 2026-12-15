# Verify on the live site

> Source of truth for agents. Verify against code before acting (grep the names). Update this page when it changes; add a line to [log](log.md).

- Use Playwright (`require('playwright')`, Chromium is preinstalled in cloud sessions) with `devices['iPhone 13']`.
- Log in as `ae` with `process.env.P`.
- Search a unit by typing it in `#fQ`. The app opens it on an exact match.
- Use screenshots at deviceScaleFactor 1 for yourself and 2 for images you send the owner.

Test units with data:
- **905**: 45 photos.
- **1001**, **608**: bathroom 2 items.
- **327**: POY defects.

Performance check: iPhone 13 profile + `Emulation.setCPUThrottlingRate 4`.
- Baseline 2026-12-12:

  | step | time |
  |---|---|
  | open unit | ~600 ms |
  | open item | ~180 ms |
  | close item | ~230 ms |
  | back to map | ~870 ms |

- On a real phone this is roughly ÷4.
- "Back to map" is the slowest. It rebuilds all 2,541 cells plus a browser layout. The proposed next step is caching each cell's HTML until its data changes; this is not done.
