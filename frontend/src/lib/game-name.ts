import { fill } from "@/lib/fill";
import type { ReviewMove } from "@/lib/review";
import { messages } from "@/messages/en";

type Named = Pick<ReviewMove, "gameId" | "opponent" | "playedAt">;

const DAY = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** "3 Oct 2026", or "" without a readable date. */
export function dayLabel(iso: string | null): string {
  const date = iso ? new Date(iso) : null;
  return date && !Number.isNaN(date.getTime()) ? DAY.format(date) : "";
}

/** A game as its player knows it: opponent and date. The id is only a fallback for a game with no details. */
export function gameName(game: Named): string {
  if (!game.opponent) {
    return fill(messages.gameNameId, { game: game.gameId });
  }
  const day = dayLabel(game.playedAt);
  return day
    ? fill(messages.gameNameDated, { opponent: game.opponent, date: day })
    : fill(messages.gameNameOpponent, { opponent: game.opponent });
}

export function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
