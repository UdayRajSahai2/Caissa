import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { answerApi, signIn } from "./session";

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter(({ impact }) => impact === "serious" || impact === "critical")).toEqual([]);
}

test.beforeEach(async ({ context, page }) => {
  await signIn(context);
  await answerApi(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
});

const VIEWS = [
  { path: "/player/hikaru", heading: "Practice what you missed" },
  { path: "/player/hikaru?view=report", heading: "Are you improving?" },
  { path: "/player/hikaru?view=puzzles", heading: /^Puzzle 1 of / },
  { path: "/player/hikaru?view=lessons", heading: "Your analysis" },
  { path: "/player/hikaru/games", heading: "Recent games" },
  { path: "/progress", heading: "Badges" },
  { path: "/account", heading: /./ },
];

for (const theme of ["light", "dark"] as const) {
  for (const view of VIEWS) {
    test(`${view.path} has no serious accessibility violations, ${theme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(view.path);
      await expect(page.getByRole("heading", { name: view.heading }).first()).toBeVisible();
      await expectAccessible(page);
    });
  }
}

test("a puzzle can be solved with the keyboard alone", async ({ page }) => {
  await page.goto("/player/hikaru?view=puzzles");
  const board = page.getByRole("group", { name: "White to move. Find the best move." });
  await board.getByRole("button", { name: "g1, white knight" }).focus();
  await page.keyboard.press("Enter");
  await expect(board.getByRole("button", { name: "f3, can move here" })).toBeVisible();
  for (const key of ["ArrowUp", "ArrowUp", "ArrowLeft", "Enter"]) {
    await page.keyboard.press(key);
  }
  await expect(page.getByText("Correct. Nf3 is the best move.")).toBeVisible();
  await expectAccessible(page);
});

test("nothing scrolls sideways at 320 px (WCAG 1.4.10)", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/player/hikaru", "/player/hikaru?view=report", "/player/hikaru?view=puzzles"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});
