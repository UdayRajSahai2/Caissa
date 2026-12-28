import { describe, expect, it } from "vitest";
import { gamesPath, playerNameFromSegment, playerPath, readGameLink, readPlayerView } from "@/lib/player";

describe("player urls", () => {
  it("builds the dashboard, view, and games paths", () => {
    expect(playerPath("hikaru")).toBe("/player/hikaru");
    expect(playerPath("hikaru", "heatmap")).toBe("/player/hikaru");
    expect(playerPath("hikaru", "puzzles")).toBe("/player/hikaru?view=puzzles");
    expect(gamesPath("Magnus_C-1")).toBe("/player/Magnus_C-1/games");
  });

  it("opens the heatmap for a missing or unknown view", () => {
    expect(readPlayerView(null)).toBe("heatmap");
    expect(readPlayerView("<script>")).toBe("heatmap");
    expect(readPlayerView("lessons")).toBe("lessons");
  });

  it("reads back the review link it builds, and ignores anything malformed (HMP-04)", () => {
    const path = gamesPath("hikaru", { gameId: "42", ply: 23 });
    expect(path).toBe("/player/hikaru/games?game=42&ply=23");
    expect(readGameLink(new URLSearchParams(path.split("?")[1]))).toEqual({ gameId: "42", ply: 23 });
    for (const query of ["", "game=42", "game=42&ply=-1", "game=../x&ply=2", "game=42&ply=99999"]) {
      expect(readGameLink(new URLSearchParams(query))).toBeNull();
    }
  });
});

describe("player name from the url", () => {
  it("accepts a valid name and rejects anything else without throwing", () => {
    expect(playerNameFromSegment("hikaru")).toBe("hikaru");
    expect(playerNameFromSegment("ab")).toBeNull();
    expect(playerNameFromSegment("%3Cscript%3E")).toBeNull();
    expect(playerNameFromSegment("%E0%A4%A")).toBeNull();
  });
});
