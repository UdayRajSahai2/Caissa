"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Ban, CheckCircle2, Eye, Lightbulb, MapPin, XCircle } from "lucide-react";
import { BoardTools } from "@/components/board-tools";
import { Button } from "@/components/button";
import { EngineLine } from "@/components/engine-line";
import { MoveInput } from "@/components/move-input";
import { ReviewBoard } from "@/components/review-board";
import { playBoardSound } from "@/lib/board-sound";
import { applyUci, moveSoundKind, ownsSquare, readPieces, type BoardOrientation } from "@/lib/chess-board";
import { gameName } from "@/lib/game-name";
import type { HeatPiece } from "@/lib/heat-board";
import { legalMoves } from "@/lib/legal-moves";
import { sideName } from "@/lib/lesson-copy";
import { arrowCaption, arrowEnds, betterMoveLabel, isBestAttempt, type LineMove, type ReviewMove } from "@/lib/review";
import { fill, pieceName } from "@/lib/weakness-copy";
import { messages } from "@/messages/en";
import styles from "./puzzle-attempt.module.css";

export type PuzzleOutcome = "solved" | "missed";

type Status = "playing" | "solved" | "revealed";

/** 0: no help. 1: the piece to move is shown. 2: its target square is shown too. */
type HintLevel = 0 | 1 | 2;

/** A wrong move stays on the board this long, then the piece slides back. */
const WRONG_SNAP_MS = 700;
/** The result chime follows the move sound instead of covering it. */
const CHIME_DELAY_S = 0.14;

/**
 * One puzzle from the player's own blunder (PUZ-01, PUZ-04, PUZ-05).
 * Click, drag, or keyboard to move; every result is written as text as well as heard.
 * Hints come in steps, like Chess.com: first the piece to move, then where it goes, then the solution.
 * Extra content (the trainer's feedback and navigation) sits in the panel beside the board.
 */
export function PuzzleAttempt({
  move,
  orientation,
  onResult,
  children,
}: {
  move: ReviewMove;
  orientation: BoardOrientation;
  onResult?: (outcome: PuzzleOutcome) => void;
  children?: ReactNode;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [travel, setTravel] = useState<string | null>(null);
  const [wrongSquare, setWrongSquare] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("playing");
  const [missed, setMissed] = useState(false);
  const [hint, setHint] = useState<HintLevel>(0);
  const [spoken, setSpoken] = useState("");
  const [illegal, setIllegal] = useState(false);
  const [flipped, setFlipped] = useState(false);
  /** After the answer: which move of the engine's line is on the board, from 1. */
  const [lineStep, setLineStep] = useState(1);
  const reported = useRef(false);
  const snapTimer = useRef(0);
  const best = arrowEnds(move.bestUci);
  const bestLabel = betterMoveLabel(move);
  const legal = useMemo(() => legalMoves(move.fen), [move.fen]);
  const targets = new Map(legal.filter((item) => item.from === selected).map((item) => [item.to, item]));
  const line = move.bestLine.length > 0 ? move.bestLine : [{ uci: move.bestUci, san: bestLabel }];
  const mover = best ? readPieces(move.fen).find((piece) => piece.square === best.from) : undefined;
  const moverName = mover ? pieceName(mover.code.toLowerCase() as HeatPiece) : "";

  useEffect(() => () => window.clearTimeout(snapTimer.current), []);

  function report(outcome: PuzzleOutcome) {
    if (!reported.current) {
      reported.current = true;
      onResult?.(outcome);
    }
  }

  function attempt(from: string, to: string) {
    if (status !== "playing") {
      return;
    }
    if (!legal.some((item) => item.from === from && item.to === to)) {
      // Not a chess move, so not an answer either: say so and leave the puzzle as it was.
      setSelected(null);
      setIllegal(true);
      return;
    }
    window.clearTimeout(snapTimer.current);
    setSelected(null);
    setIllegal(false);
    if (isBestAttempt(from, to, move.bestUci)) {
      playBoardSound(moveSoundKind(move.fen, move.bestUci, move.bestSan));
      playBoardSound("correct", CHIME_DELAY_S);
      setTravel(move.bestUci);
      setWrongSquare(null);
      setStatus("solved");
      setSpoken("");
      report(missed ? "missed" : "solved");
      return;
    }
    playBoardSound(moveSoundKind(move.fen, `${from}${to}`));
    playBoardSound("wrong", CHIME_DELAY_S);
    setTravel(`${from}${to}`);
    setWrongSquare(to);
    setMissed(true);
    setSpoken("");
    snapTimer.current = window.setTimeout(() => {
      setTravel(null);
      setWrongSquare(null);
    }, WRONG_SNAP_MS);
  }

  function choose(square: string) {
    if (status !== "playing") {
      return;
    }
    if (ownsSquare(move.fen, square) && square !== selected) {
      const squares = [...new Set(legal.filter((item) => item.from === square).map((item) => item.to))];
      setSelected(square);
      setIllegal(false);
      setSpoken(
        squares.length > 0
          ? fill(messages.puzzleSelected, { square, squares: squares.join(", ") })
          : fill(messages.puzzleSelectedStuck, { square }),
      );
      return;
    }
    if (!selected || square === selected) {
      setSelected(null);
      return;
    }
    attempt(selected, square);
  }

  function showLine(step: number) {
    const played = line[step - 1];
    if (played) {
      playBoardSound(moveSoundKind(lineFen(move.fen, line, step), played.uci, played.san));
      setLineStep(step);
    }
  }

  function nextHint() {
    window.clearTimeout(snapTimer.current);
    setTravel(null);
    setWrongSquare(null);
    setIllegal(false);
    // A hint means the puzzle no longer counts as solved on the first try (as on Chess.com).
    setMissed(true);
    setHint((level) => (level === 0 ? 1 : 2));
  }

  function showSolution() {
    window.clearTimeout(snapTimer.current);
    playBoardSound(moveSoundKind(move.fen, move.bestUci, move.bestSan));
    setHint(0);
    setWrongSquare(null);
    setSelected(null);
    setTravel(move.bestUci);
    setStatus("revealed");
    report("missed");
  }

  const done = status !== "playing";
  const view = flipped ? (orientation === "white" ? "black" : "white") : orientation;
  const hintSquares = !done && best ? (hint === 2 ? [best.from, best.to] : hint === 1 ? [best.from] : []) : [];

  return (
    <article className={styles.puzzle}>
      <div className={styles.layout}>
        <div className={styles.board}>
          <ReviewBoard
            fen={done ? lineFen(move.fen, line, lineStep) : move.fen}
            orientation={view}
            label={fill(messages.puzzleToMove, { side: sideName(move.fen) })}
            travelUci={(done ? line[lineStep - 1]?.uci : travel) ?? undefined}
            selectedSquare={selected}
            wrongSquare={wrongSquare}
            hintSquares={hintSquares}
            targets={targets}
            onSquare={choose}
            onCancel={() => setSelected(null)}
            canDrag={(square) => !done && ownsSquare(move.fen, square)}
            onDrop={attempt}
            arrows={done && lineStep === 1 ? [{ uci: move.bestUci, tone: "best" }] : []}
          />
          <BoardTools flipped={flipped} onFlip={() => setFlipped((value) => !value)} />
        </div>
        <div className={styles.side}>
          <p className={styles.prompt}>{fill(messages.puzzleToMove, { side: sideName(move.fen) })}</p>
          <p className={styles.context}>
            {fill(messages.puzzleGameContext, { game: gameName(move), move: Math.ceil(move.ply / 2), san: move.san })}
          </p>
          <p className="visually-hidden" aria-live="polite">
            {spoken}
          </p>
          <div role="status" className={styles.status}>
            {status === "solved" ? (
              <p className={styles.right}>
                <CheckCircle2 size={20} strokeWidth={1.75} aria-hidden="true" />
                {fill(messages.puzzleCorrect, { best: bestLabel })}
              </p>
            ) : null}
            {status === "revealed" ? (
              <p className={styles.revealed}>
                <Eye size={20} strokeWidth={1.75} aria-hidden="true" />
                {fill(messages.puzzleSolutionShown, { best: bestLabel })}
              </p>
            ) : null}
            {status === "playing" && hint > 0 && best ? (
              <p className={styles.hinted}>
                <Lightbulb size={20} strokeWidth={1.75} aria-hidden="true" />
                {hint === 1
                  ? fill(messages.puzzleHintPiece, { piece: moverName, square: best.from })
                  : fill(messages.puzzleHintTarget, { piece: moverName, from: best.from, to: best.to })}
              </p>
            ) : null}
            {status === "playing" && illegal ? (
              <p className={styles.hinted}>
                <Ban size={20} strokeWidth={1.75} aria-hidden="true" />
                {messages.puzzleIllegal}
              </p>
            ) : null}
            {status === "playing" && missed && hint === 0 && !illegal ? (
              <p className={styles.wrong}>
                <XCircle size={20} strokeWidth={1.75} aria-hidden="true" />
                {messages.puzzleNotQuite}
              </p>
            ) : null}
          </div>
          {done && move.replySan ? (
            <p className={styles.context}>{fill(messages.puzzlePunished, { san: move.san, reply: move.replySan })}</p>
          ) : null}
          {done && line.length > 1 ? <EngineLine line={line} ply={move.ply} step={lineStep} onStep={showLine} /> : null}
          {done ? <p className="visually-hidden">{arrowCaption(move.playedUci, move.bestUci)}</p> : null}
          {!done ? (
            <div className={styles.actions}>
              {hint < 2 ? (
                <Button variant="secondary" onClick={nextHint} disabled={!best}>
                  {hint === 0 ? (
                    <Lightbulb size={20} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <MapPin size={20} strokeWidth={1.75} aria-hidden="true" />
                  )}
                  {hint === 0 ? messages.puzzleHint : messages.puzzleHintMore}
                </Button>
              ) : null}
              <Button variant="tertiary" onClick={showSolution}>
                <Eye size={20} strokeWidth={1.75} aria-hidden="true" />
                {messages.puzzleShowSolution}
              </Button>
            </div>
          ) : null}
          {!done ? <MoveInput fen={move.fen} onMove={attempt} /> : null}
          {children}
          <p className={styles.help}>{messages.puzzleKeyboard}</p>
        </div>
      </div>
    </article>
  );
}

/** The position before a move of the line, counted from 1. */
function lineFen(fen: string, line: readonly LineMove[], step: number): string {
  return line.slice(0, step - 1).reduce((position, played) => applyUci(position, played.uci), fen);
}
