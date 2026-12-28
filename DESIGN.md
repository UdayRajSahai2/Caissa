# Design: Caissa

**Status: in use.** The app in `frontend/` follows this. Section 14 of [`game-insights-spec.md`](game-insights-spec.md) is the binding version, and [`frontend/src/styles/tokens.css`](frontend/src/styles/tokens.css) holds the values. [`design/blue-board/`](design/blue-board/) keeps the first mockups, which still show the pale blue that was dropped.

## The idea

A plain page, warm ivory or near-black, with the board in a royal blue frame edged in gold. The move that lost the game is the loudest thing on it.

## One color, one job

| Color | Job | Never |
| --- | --- | --- |
| Gold `action` | The main button and the frame's edge; links and icons in dark | Headings, data, verdicts |
| Bright royal blue `primary` | Links, outlined buttons, focus and icons in light | Data |
| Deep royal blue `field` | The frame around every board; headings in light | Page or header backgrounds |
| Ivory and blue `board-*` | The board | Buttons |
| Red, orange, yellow, green | Verdicts and errors | Headings, bars, decoration |
| Plum `heat-1` to `heat-4` | Blunder counts: heatmap and phase bars | Verdicts, buttons |
| Midnight blue `deep` | Footer, share card | Buttons |
| Quiet neutrals | Page, panels, text | |

**Light and dark must look clearly different.** Light is a warm ivory page with white cards, dark is near-black. Arrows and pins stay the same in both; dark only dims the squares a little.

## Verdicts

Each verdict has a shape, a chess mark, a color and a word, so color never carries it alone.

| Verdict | Shape | Mark | Light | Dark |
| --- | --- | --- | --- | --- |
| Blunder | Octagon | ?? | `#a70123` | `#d32d43` |
| Mistake | Rounded square | ? | `#f28f29` | `#f28f29` |
| Inaccuracy | Diamond | ?! | `#f7e555` | `#f7e555` |
| Best | Circle | Tick | `#298973` | `#80e2b9` |

- A good move gets no pin.
- The word beside a pin is ink, never the verdict color.
- On the board, the blunder arrow is solid and the best arrow is dashed. Pieces sit above arrows. A pin sits on the corner away from the arrow.

## Type

- **Lexend** for headings: 800 for the page title, 700 for sections, 600 for titles.
- **Atkinson Hyperlegible Next** for everything else, moves included. The letter l and the digit 1 look different, and so do the letter O and zero.
- Two families only. Load them with `next/font`.
- Sentence case, no tracked capitals, no small label above a heading.

## Controls

- **Primary:** gold fill, 12px radius, 48px tall. One per screen where possible.
- **Secondary:** royal blue outline (gold in dark mode), same size.
- **Chosen option:** ink fill.
- **Chosen heat square:** a two-tone ring, never a new fill.
- **Focus:** a 3px ring that appears at once.

## Measured on 2026-12-26

- **Contrast:** body text on its page, panel and field colors is at least 4.5:1, and control edges at least 3:1, in both themes. The lowest text pair is white on dark-theme blunder red, 4.7:1. The tick on light-theme Best is 4.1:1, against 3:1 for an icon.
- **High-contrast board (2026-12-28):** white and near-black squares are 13.4:1 against each other, and every piece has an outline in the opposite tone.
- **Telling verdicts apart:** OKLab distance × 100, with color blindness simulated by the Machado 2009 matrices. Higher is easier.

| Closest pair of verdicts | Before (light) | Blue Board, light | Blue Board, dark |
| --- | --- | --- | --- |
| Full color vision | 7.8 | 20.6 | 16.3 |
| Red-green color blind (protan or deutan) | 0.7 | 12.3 | 12.7 |

- **axe (WCAG 2.2 AA rules):** no findings on the three mockup pages, light and dark, at 1440 and 375px. This is not a certification.

Measure again whenever a color changes.

## In the app

- Tokens keep the app's names: `--bg`, `--surface`, `--surface-2`, `--text`, `--primary`, `--border`.
- `--error` and `--success` are text shades. Pins use `--blunder`, `--mistake`, `--inaccuracy` and `--best`.
- Verdict pins come from `verdict-pin.tsx`. Heatmap steps live in `lib/heat-board.ts`.
- The frame comes with `review-board.tsx`. The home page's frame also holds the caption.
