/** WRP-01, WRP-04: what the scored games themselves say: results by opening, and whether the player improves. */
import type { ReviewMove } from "@/lib/review";

export type ReportGame = {
  id: string;
  opponent: string;
  opening: string;
  result: string;
  playedAt: string | null;
};

export type OpeningRow = {
  name: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  /** Points won out of 100: a win counts 1, a draw a half. */
  score: number;
  /** Blunders in the opening phase of these games. */
  blunders: number;
};

export type TrendGroup = { from: string | null; to: string | null; games: number; perGame: number };

export type Trend = {
  groups: TrendGroup[];
  direction: "better" | "worse" | "steady";
  /** Blunders per game in the older and the newer half. */
  before: number;
  after: number;
};

export const OPENING_ROWS = 6;
/** Fewer games than this say more about luck than about the opening. */
const OPENING_MIN_GAMES = 3;
const TREND_MIN_GAMES = 10;
const TREND_GROUP_GAMES = 5;
const TREND_MAX_GROUPS = 6;
const STEADY_SHARE = 0.1;

export function readReportGames(value: unknown): ReportGame[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) {
      return [];
    }
    const raw = item as Record<string, unknown>;
    if (typeof raw.id !== "string") {
      return [];
    }
    return [
      {
        id: raw.id,
        opponent: typeof raw.opponent === "string" ? raw.opponent : "",
        opening: typeof raw.opening === "string" ? raw.opening : "",
        result: typeof raw.result === "string" ? raw.result : "unknown",
        playedAt: typeof raw.played_at === "string" ? raw.played_at : null,
      },
    ];
  });
}

/** Openings by how often they were played. Games without a known opening are left out. */
export function openingRows(games: readonly ReportGame[], moves: readonly ReviewMove[]): OpeningRow[] {
  const blunders = countByGame(moves.filter((move) => move.phase === "opening"));
  const byName = new Map<string, ReportGame[]>();
  for (const game of games) {
    if (game.opening) {
      byName.set(game.opening, [...(byName.get(game.opening) ?? []), game]);
    }
  }
  return [...byName]
    .map(([name, own]) => ({
      name,
      games: own.length,
      ...results(own),
      blunders: own.reduce((sum, game) => sum + (blunders.get(game.id) ?? 0), 0),
    }))
    .sort((left, right) => right.games - left.games || left.name.localeCompare(right.name));
}

/** The lowest-scoring opening with enough games, only when it is below the player's overall result. */
export function weakestOpening(rows: readonly OpeningRow[], games: readonly ReportGame[]): OpeningRow | null {
  const overall = results(games).score;
  const [worst] = rows
    .filter((row) => row.games >= OPENING_MIN_GAMES && row.score < overall)
    .sort((left, right) => left.score - right.score || right.games - left.games);
  return worst ?? null;
}

/** WRP-04: equal groups of games, oldest first. Null until there are enough games to compare. */
export function buildTrend(games: readonly ReportGame[], moves: readonly ReviewMove[]): Trend | null {
  if (games.length < TREND_MIN_GAMES) {
    return null;
  }
  const blunders = countByGame(moves);
  const ordered = [...games].sort((left, right) => (left.playedAt ?? "").localeCompare(right.playedAt ?? ""));
  const rate = (own: readonly ReportGame[]) =>
    own.reduce((sum, game) => sum + (blunders.get(game.id) ?? 0), 0) / own.length;
  const count = Math.min(TREND_MAX_GROUPS, Math.floor(ordered.length / TREND_GROUP_GAMES));
  const groups = Array.from({ length: count }, (_, index) => {
    const own = ordered.slice(
      Math.round((index * ordered.length) / count),
      Math.round(((index + 1) * ordered.length) / count),
    );
    return {
      from: own[0]?.playedAt ?? null,
      to: own[own.length - 1]?.playedAt ?? null,
      games: own.length,
      perGame: oneDecimal(rate(own)),
    };
  });
  const half = Math.floor(ordered.length / 2);
  const before = rate(ordered.slice(0, half));
  const after = rate(ordered.slice(half));
  const steady = Math.abs(after - before) <= before * STEADY_SHARE;
  return {
    groups,
    direction: steady ? "steady" : after < before ? "better" : "worse",
    before: oneDecimal(before),
    after: oneDecimal(after),
  };
}

function results(games: readonly ReportGame[]) {
  const wins = games.filter((game) => game.result === "win").length;
  const draws = games.filter((game) => game.result === "draw").length;
  const losses = games.filter((game) => game.result === "loss").length;
  const decided = wins + draws + losses;
  return { wins, draws, losses, score: decided > 0 ? Math.round(((wins + draws / 2) / decided) * 100) : 0 };
}

function countByGame(moves: readonly ReviewMove[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const move of moves) {
    counts.set(move.gameId, (counts.get(move.gameId) ?? 0) + 1);
  }
  return counts;
}

function oneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}
