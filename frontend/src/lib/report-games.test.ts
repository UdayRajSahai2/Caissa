import { describe, expect, it } from "vitest";
import { capitalized, gameName } from "@/lib/game-name";
import { buildTrend, openingRows, readReportGames, weakestOpening, type ReportGame } from "@/lib/report-games";
import type { ReviewMove } from "@/lib/review";

function game(id: number, overrides: Partial<ReportGame> = {}): ReportGame {
  const day = String(id).padStart(2, "0");
  return { id: String(id), opponent: "bob", opening: "", result: "win", playedAt: `2026-10-${day}T10:00:00Z`, ...overrides };
}

function blunder(gameId: number, phase = "middlegame"): ReviewMove {
  return {
    san: "Nf3",
    ply: 21,
    phase,
    severityCp: 300,
    square: "f3",
    underTimePressure: false,
    fen: "",
    playedUci: "",
    bestUci: "",
    bestSan: "",
    replyUci: "",
    replySan: "",
    bestLine: [],
    singleBest: false,
    opponent: "",
    playedAt: null,
    gameId: String(gameId),
  };
}

const ids = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);

describe("report games payload", () => {
  it("skips malformed games and fills missing details", () => {
    expect(readReportGames(null)).toEqual([]);
    expect(readReportGames([null, { id: 3 }, { id: "3" }])).toEqual([
      { id: "3", opponent: "", opening: "", result: "unknown", playedAt: null },
    ]);
  });
});

describe("openings (WRP-01)", () => {
  const games = [
    game(1, { opening: "Sicilian Defense", result: "loss" }),
    game(2, { opening: "Sicilian Defense", result: "loss" }),
    game(3, { opening: "Sicilian Defense", result: "draw" }),
    game(4, { opening: "Italian Game" }),
    game(5, { opening: "French Defense", result: "loss" }),
    game(6),
  ];

  it("counts results and only the blunders made in the opening", () => {
    const rows = openingRows(games, [blunder(1, "opening"), blunder(1), blunder(4, "opening")]);
    expect(rows.map((row) => row.name)).toEqual(["Sicilian Defense", "French Defense", "Italian Game"]);
    expect(rows[0]).toEqual({
      name: "Sicilian Defense",
      games: 3,
      wins: 0,
      draws: 1,
      losses: 2,
      score: 17,
      blunders: 1,
    });
  });

  it("names a weakest opening only with enough games and a below-average score", () => {
    expect(weakestOpening(openingRows(games, []), games)?.name).toBe("Sicilian Defense");
    const even = ids(1, 4).map((id) => game(id, { opening: "Italian Game" }));
    expect(weakestOpening(openingRows(even, []), even)).toBeNull();
    expect(weakestOpening([], [])).toBeNull();
  });
});

describe("trend (WRP-04)", () => {
  it("stays quiet with fewer than ten games", () => {
    expect(buildTrend(ids(1, 9).map((id) => game(id)), [])).toBeNull();
  });

  it("compares the older half with the newer half, whatever order the games arrive in", () => {
    const games = ids(1, 20).map((id) => game(id)).reverse();
    const trend = buildTrend(games, ids(1, 10).flatMap((id) => [blunder(id), blunder(id)]).concat(ids(11, 20).map((id) => blunder(id))));
    expect(trend).toMatchObject({ direction: "better", before: 2, after: 1 });
    expect(trend?.groups.map((group) => [group.games, group.perGame])).toEqual([[5, 2], [5, 2], [5, 1], [5, 1]]);
    expect(trend?.groups[0]?.from).toBe("2026-10-01T10:00:00Z");
  });

  it("calls a small change steady and a rise worse", () => {
    const games = ids(1, 10).map((id) => game(id));
    expect(buildTrend(games, [])).toMatchObject({ direction: "steady", before: 0, after: 0 });
    expect(buildTrend(games, ids(6, 10).map((id) => blunder(id)))).toMatchObject({ direction: "worse", before: 0, after: 1 });
  });
});

describe("game names", () => {
  it("names a game by opponent and date, then by what is known", () => {
    expect(gameName({ gameId: "7", opponent: "bob", playedAt: "2026-10-03T23:30:00Z" })).toMatch(/^your game against bob \(.*3.*2026\)$/);
    expect(gameName({ gameId: "7", opponent: "bob", playedAt: "soon" })).toBe("your game against bob");
    expect(gameName({ gameId: "7", opponent: "", playedAt: null })).toBe("game 7");
    expect(capitalized("game 7")).toBe("Game 7");
  });
});
