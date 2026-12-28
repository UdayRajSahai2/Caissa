import { describe, expect, it } from "vitest";
import { legalMoves, parseTypedMove } from "@/lib/legal-moves";
import reference from "@/lib/legal-moves.fixture.json";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function uci(fen: string, text: string): string {
  const typed = parseTypedMove(fen, text);
  return typed.kind === "move" ? `${typed.move.from}${typed.move.to}${typed.move.promotion}` : typed.kind;
}

describe("legalMoves", () => {
  it("matches python-chess on every reference position (castling, pins, checks, en passant, promotion)", () => {
    for (const { fen, moves } of reference) {
      expect(legalMoves(fen).map((move) => move.from + move.to + move.promotion).sort(), fen).toEqual(moves);
    }
  });

  it("returns nothing for text that is not a position", () => {
    expect(legalMoves("")).toEqual([]);
    expect(legalMoves("not a board w - - 0 1")).toEqual([]);
  });
});

describe("parseTypedMove", () => {
  it("reads chess notation and squares", () => {
    expect(uci(START, "Nf3")).toBe("g1f3");
    expect(uci(START, " e4! ")).toBe("e2e4");
    expect(uci(START, "G1F3")).toBe("g1f3");
    expect(uci(START, "g1-f3")).toBe("g1f3");
  });

  it("refuses illegal moves and nonsense", () => {
    expect(uci(START, "Nf6")).toBe("illegal");
    expect(uci(START, "e2e5")).toBe("illegal");
    expect(uci(START, "")).toBe("illegal");
    expect(uci(START, "<b>")).toBe("illegal");
  });

  it("asks which piece when two can go to the square", () => {
    const rooks = "4k3/8/8/8/8/8/4K3/R6R w - - 0 1";
    expect(uci(rooks, "Rd1")).toBe("ambiguous");
    expect(uci(rooks, "Rad1")).toBe("a1d1");
  });

  it("tells a bishop from a b-pawn, and reads castling and promotion", () => {
    const fen = "4k3/8/8/8/8/2n5/1P1B4/4K2R w K - 0 1";
    expect(uci(fen, "bxc3")).toBe("b2c3");
    expect(uci(fen, "Bxc3")).toBe("d2c3");
    expect(uci(fen, "O-O")).toBe("e1g1");
    const pawn = "7k/4P3/8/8/8/8/8/K7 w - - 0 1";
    expect(uci(pawn, "e8")).toBe("e7e8q");
    expect(uci(pawn, "e8=N+")).toBe("e7e8n");
  });
});
