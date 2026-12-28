# Accessibility log

Caissa aims to be aligned with WCAG 2.2 Level AA. This is a goal, not a certification: no formal audit has been
completed. The public statement is the `/accessibility` page; this file records what was checked, how, and when.

## Checked automatically

Every push runs these. A new serious or critical axe violation fails the build (A11-16).

| Check | Covers |
| --- | --- |
| axe through Playwright (`npm run test:a11y`) | Landing, sign-in, Learn, statement, all four player views, games, progress, and account pages, light and dark |
| Keyboard-only puzzle (`e2e/signed-in.spec.ts`) | Pick up a piece, hear where it can go, move it, read the result |
| Reflow at 320 px (`e2e/signed-in.spec.ts`) | No sideways scrolling on the landing page and three player views |
| Lighthouse | Accessibility score of at least 95 on five public pages |
| Unit tests | Heat color contrast in both themes, names of squares, announcements |

## Checked by hand

| Date | What | Result |
| --- | --- | --- |
| 2026-12-28 | Browser run on real games at 320, 375, and 1440 px, in light, dark, and high-contrast board modes, with axe | No axe violations of any level. Fixed: two landmarks with one name, and a phone header that could cover the focused control |
| 2026-12-28 | High-contrast board squares, computed with the WCAG formula | 13.4:1 |

## Not checked yet

- A full pass with NVDA on Windows or VoiceOver on macOS or iOS. Automated checks cannot replace it.
- A 200% browser zoom pass by hand. The 320 px check covers the same reflow, not text-only zoom.
- Windows forced-colors mode by hand.
- Color-vision simulation of the heatmap. Counts are always written on the squares, and a table shows the same data.

Found a barrier? [Open an issue](https://github.com/UdayRajSahai2/Caissa/issues/new).
