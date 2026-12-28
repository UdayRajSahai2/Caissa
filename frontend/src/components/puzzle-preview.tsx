"use client";

import { useId } from "react";
import { Puzzle } from "lucide-react";
import { Button } from "@/components/button";
import { MiniBoard } from "@/components/mini-board";
import { sideToMove } from "@/lib/chess-board";
import { buildPuzzleSet, puzzleKey } from "@/lib/puzzle-set";
import type { ReviewMove } from "@/lib/review";
import { fill } from "@/lib/fill";
import { messages } from "@/messages/en";
import styles from "./puzzle-preview.module.css";

const SHOWN = 3;

/** Under the heatmap (spec 14.8): from seeing the mistake straight to practising it. */
export function PuzzlePreview({ moves, onOpen }: { moves: readonly ReviewMove[]; onOpen: () => void }) {
  const headingId = useId();
  const puzzles = buildPuzzleSet(moves, "weakest");
  if (puzzles.length === 0) {
    return null;
  }
  return (
    <section className={styles.preview} aria-labelledby={headingId}>
      <div className={styles.copy}>
        <h3 id={headingId}>{messages.puzzlePreviewHeading}</h3>
        <p>{messages.puzzlePreviewBody}</p>
        <Button onClick={onOpen}>
          <Puzzle size={20} strokeWidth={1.75} aria-hidden="true" />
          {puzzles.length === 1 ? messages.puzzlePreviewOpenOne : fill(messages.puzzlePreviewOpen, { count: puzzles.length })}
        </Button>
      </div>
      <div className={styles.boards} aria-hidden="true">
        {puzzles.slice(0, SHOWN).map((move) => (
          <MiniBoard key={puzzleKey(move)} fen={move.fen} orientation={sideToMove(move.fen)} />
        ))}
      </div>
    </section>
  );
}
