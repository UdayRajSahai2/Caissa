import type { BrowserContext, Page } from "@playwright/test";
import { encode } from "next-auth/jwt";

export const E2E_PORT = 3100;
export const E2E_URL = `http://localhost:${E2E_PORT}`;
/** Only for the throwaway test server. */
export const E2E_SECRET = "e2e-only-not-a-real-secret";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/** The session cookie Auth.js would set after a real sign-in. */
export async function signIn(context: BrowserContext): Promise<void> {
  const value = await encode({ token: { name: "Test", userKey: "github:1" }, secret: E2E_SECRET });
  await context.addCookies([{ name: "next-auth.session-token", value, url: E2E_URL }]);
}

const blunder = (game: number, square: string, played: string, san: string) => ({
  game_id: String(game),
  opponent: "bob",
  played_at: "2026-10-03T10:00:00Z",
  san,
  ply: 1,
  phase: "opening",
  severity_cp: 250,
  square,
  under_time_pressure: false,
  fen: START,
  played_uci: played,
  best_uci: "g1f3",
  best_san: "Nf3",
  reply_uci: "e7e5",
  reply_san: "e5",
  best_line: [
    { uci: "g1f3", san: "Nf3" },
    { uci: "d7d5", san: "d5" },
  ],
  single_best: true,
});

const games = Array.from({ length: 12 }, (_, index) => ({
  id: String(index + 1),
  opponent: "bob",
  opening: index % 2 === 0 ? "Italian Game" : "Sicilian Defense",
  result: index % 2 === 0 ? "win" : "loss",
  played_at: `2026-10-${String(index + 1).padStart(2, "0")}T10:00:00Z`,
}));

const report = {
  username: "hikaru",
  games_total: 12,
  games_analyzed: 12,
  games_scored: 12,
  games,
  blunders: [blunder(1, "f4", "f2f4", "f4"), blunder(2, "g4", "g2g4", "g4"), blunder(3, "g4", "g2g4", "g4")],
};

const progress = {
  xp: 40,
  rank: "Pawn",
  rank_xp: 0,
  next_rank: "Knight",
  next_rank_xp: 150,
  streak: 2,
  best_streak: 3,
  goal: 3,
  today_solved: 1,
  badges: [],
  learned_by_phase: { opening: 0, middlegame: 0, endgame: 0 },
  lessons_done: [],
  reviewed: 0,
  puzzles: [],
};

/** Answers the app's own API calls, so these tests need no backend. */
export async function answerApi(page: Page): Promise<void> {
  await page.route("**/api/caissa/**", (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api/caissa/", "");
    if (path === "library/hikaru/report") {
      return route.fulfill({ json: report });
    }
    if (path === "library/hikaru/games") {
      return route.fulfill({ json: { page: 1, page_size: 10, total: 0, games: [] } });
    }
    if (path === "library/hikaru") {
      return route.fulfill({ json: { username: "hikaru", status: "ready", job_id: null } });
    }
    if (path === "me/players") {
      return route.fulfill({ json: { players: ["hikaru"] } });
    }
    if (path === "me/progress") {
      return route.fulfill({ json: progress });
    }
    if (path.startsWith("me/activity/")) {
      return route.fulfill({ json: { ...progress, xp: 50, xp_gained: 10, today_solved: 2 } });
    }
    return route.fulfill({ status: 404, json: { detail: "Not part of this test." } });
  });
}
