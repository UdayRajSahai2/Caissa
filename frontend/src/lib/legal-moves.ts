/**
 * Legal moves for one position (PUZ-04, A11-08). Small and dependency-free: the boards need to know where
 * a piece may go, and a typed move ("Nf3") has to be matched to a real one. No engine, no game history.
 */
export type LegalMove = { from: string; to: string; promotion: "" | "q" | "r" | "b" | "n"; capture: boolean };

type Position = { board: string[]; white: boolean; castling: string; passant: number };

const FILES = "abcdefgh";
const STRAIGHT = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const DIAGONAL = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
const KNIGHT = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
] as const;
const PROMOTIONS = ["q", "r", "b", "n"] as const;

export function legalMoves(fen: string): LegalMove[] {
  const position = readPosition(fen);
  if (!position) {
    return [];
  }
  return candidates(position)
    .filter((move) => !leavesKingInCheck(position, move))
    .map(({ from, to, promotion, capture }) => ({ from: name(from), to: name(to), promotion, capture }));
}

export type TypedMove = { kind: "move"; move: LegalMove } | { kind: "ambiguous" } | { kind: "illegal" };

/** Reads "Nf3", "exd5", "O-O", "e8=Q", or "g1f3" (also "g1 f3" and "g1-f3") as one legal move. */
export function parseTypedMove(fen: string, text: string): TypedMove {
  const moves = legalMoves(fen);
  const typed = text.trim().replace(/[+#!?]+$/, "");
  const squares = /^([a-h][1-8])[\s-]?([a-h][1-8])=?([qrbn])?$/i.exec(typed);
  if (squares) {
    const [, from = "", to = "", promotion = ""] = squares;
    return pickOne(
      moves.filter((move) => move.from === from.toLowerCase() && move.to === to.toLowerCase()),
      promotion,
    );
  }
  const pieces = pieceMap(fen);
  const castle = /^[o0]-?[o0](-?[o0])?$/i.exec(typed);
  if (castle) {
    const file = castle[1] ? "c" : "g";
    return pickOne(moves.filter((move) => pieces.get(move.from) === "k" && move.from[0] === "e" && move.to[0] === file), "");
  }
  // Piece letters are capitals, so "bxc3" is a pawn and "Bxc3" is a bishop.
  const san = /^([KQRBN])?([a-h])?([1-8])?x?([a-h][1-8])(?:=?([QRBNqrbn]))?$/.exec(typed);
  if (!san) {
    return { kind: "illegal" };
  }
  const [, letter = "P", file, rank, to, promotion = ""] = san;
  return pickOne(
    moves.filter(
      (move) =>
        move.to === to &&
        pieces.get(move.from) === letter.toLowerCase() &&
        (!file || move.from[0] === file) &&
        (!rank || move.from[1] === rank),
    ),
    promotion,
  );
}

/** Four promotions share their squares; without a letter the queen is meant. */
function pickOne(matches: readonly LegalMove[], promotion: string): TypedMove {
  const wanted = matches.filter((move) => move.promotion === "" || move.promotion === (promotion.toLowerCase() || "q"));
  const [move] = wanted;
  if (!move) {
    return { kind: "illegal" };
  }
  return wanted.length > 1 ? { kind: "ambiguous" } : { kind: "move", move };
}

type Candidate = { from: number; to: number; promotion: LegalMove["promotion"]; capture: boolean; passant: boolean };

/** Squares are 0 to 63 from a8 to h1, the order a FEN is written in. */
function readPosition(fen: string): Position | null {
  const [rows = "", side, castling = "-", passant = "-"] = fen.split(" ");
  const board: string[] = [];
  for (const char of rows) {
    if (char >= "1" && char <= "8") {
      board.push(...Array<string>(Number(char)).fill(""));
    } else if (char !== "/") {
      board.push(char);
    }
  }
  if (board.length !== 64) {
    return null;
  }
  return { board, white: side !== "b", castling, passant: passant === "-" ? -1 : index(passant) };
}

function candidates(position: Position): Candidate[] {
  const { board, white } = position;
  const moves: Candidate[] = [];
  const add = (from: number, to: number, passant = false) =>
    moves.push({ from, to, promotion: "", capture: passant || board[to] !== "", passant });

  board.forEach((piece, from) => {
    if (!piece || isWhite(piece) !== white) {
      return;
    }
    const kind = piece.toLowerCase();
    if (kind === "p") {
      addPawnMoves(position, from, moves);
      return;
    }
    const steps = kind === "n" ? KNIGHT : kind === "b" ? DIAGONAL : kind === "r" ? STRAIGHT : [...STRAIGHT, ...DIAGONAL];
    const slides = kind === "b" || kind === "r" || kind === "q";
    for (const [dx, dy] of steps) {
      let to = shift(from, dx, dy);
      while (to >= 0) {
        const target = board[to] ?? "";
        if (target === "" || isWhite(target) !== white) {
          add(from, to);
        }
        if (target !== "" || !slides) {
          break;
        }
        to = shift(to, dx, dy);
      }
    }
    if (kind === "k") {
      for (const to of castlingTargets(position, from)) {
        add(from, to);
      }
    }
  });
  return moves;
}

function addPawnMoves({ board, white, passant }: Position, from: number, moves: Candidate[]) {
  const forward = white ? -1 : 1;
  const push = (to: number, capture: boolean, enPassant = false) => {
    const last = to < 8 || to >= 56;
    for (const promotion of last ? PROMOTIONS : ([""] as const)) {
      moves.push({ from, to, promotion, capture, passant: enPassant });
    }
  };
  const one = shift(from, 0, forward);
  if (one >= 0 && board[one] === "") {
    push(one, false);
    const two = shift(one, 0, forward);
    const startRow = white ? 6 : 1;
    if (Math.floor(from / 8) === startRow && board[two] === "") {
      push(two, false);
    }
  }
  for (const dx of [-1, 1]) {
    const to = shift(from, dx, forward);
    const target = board[to] ?? "";
    if (to >= 0 && target !== "" && isWhite(target) !== white) {
      push(to, true);
    } else if (to >= 0 && to === passant && target === "") {
      push(to, true, true);
    }
  }
}

/** The king may not castle out of, through, or into check, and the squares between must be empty. */
function castlingTargets({ board, white, castling }: Position, king: number): number[] {
  const home = white ? 60 : 4;
  if (king !== home || attacked(board, home, !white)) {
    return [];
  }
  const rook = white ? "R" : "r";
  const empty = (...squares: number[]) => squares.every((square) => board[square] === "");
  const targets: number[] = [];
  if (castling.includes(white ? "K" : "k") && board[home + 3] === rook && empty(home + 1, home + 2)) {
    if (!attacked(board, home + 1, !white)) {
      targets.push(home + 2);
    }
  }
  if (castling.includes(white ? "Q" : "q") && board[home - 4] === rook && empty(home - 1, home - 2, home - 3)) {
    if (!attacked(board, home - 1, !white)) {
      targets.push(home - 2);
    }
  }
  return targets;
}

function leavesKingInCheck({ board, white }: Position, move: Candidate): boolean {
  const next = [...board];
  next[move.to] = next[move.from] ?? "";
  next[move.from] = "";
  if (move.passant) {
    next[move.to + (white ? 8 : -8)] = "";
  }
  const king = next.indexOf(white ? "K" : "k");
  return king >= 0 && attacked(next, king, !white);
}

function attacked(board: readonly string[], square: number, byWhite: boolean): boolean {
  const is = (at: number, kinds: string) => {
    const piece = at >= 0 ? (board[at] ?? "") : "";
    return piece !== "" && isWhite(piece) === byWhite && kinds.includes(piece.toLowerCase());
  };
  const pawnRow = byWhite ? 1 : -1;
  if (is(shift(square, -1, pawnRow), "p") || is(shift(square, 1, pawnRow), "p")) {
    return true;
  }
  if (KNIGHT.some(([dx, dy]) => is(shift(square, dx, dy), "n"))) {
    return true;
  }
  const hit = (steps: typeof STRAIGHT | typeof DIAGONAL, slider: string) =>
    steps.some(([dx, dy]) => {
      let at = shift(square, dx, dy);
      if (is(at, "k")) {
        return true;
      }
      while (at >= 0 && board[at] === "") {
        at = shift(at, dx, dy);
      }
      return is(at, slider);
    });
  return hit(STRAIGHT, "rq") || hit(DIAGONAL, "bq");
}

/** The square dx files and dy rows away, or -1 off the board. */
function shift(square: number, dx: number, dy: number): number {
  const file = (square % 8) + dx;
  const row = Math.floor(square / 8) + dy;
  return file < 0 || file > 7 || row < 0 || row > 7 ? -1 : row * 8 + file;
}

function pieceMap(fen: string): Map<string, string> {
  const board = readPosition(fen)?.board ?? [];
  return new Map(board.flatMap((piece, square) => (piece ? [[name(square), piece.toLowerCase()] as const] : [])));
}

function isWhite(piece: string): boolean {
  return piece === piece.toUpperCase();
}

function name(square: number): string {
  return `${FILES[square % 8] ?? ""}${8 - Math.floor(square / 8)}`;
}

function index(square: string): number {
  return (8 - Number(square[1])) * 8 + FILES.indexOf(square[0] ?? "");
}
