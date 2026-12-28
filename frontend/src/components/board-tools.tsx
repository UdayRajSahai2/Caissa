"use client";

import { useSyncExternalStore } from "react";
import { Contrast, FlipVertical2 } from "lucide-react";
import { boardContrast, setBoardContrast, subscribeBoardContrast } from "@/lib/board-contrast";
import { messages } from "@/messages/en";
import styles from "./board-tools.module.css";

/** Under a board (spec 14.7): turn it around, or switch every board to high contrast. */
export function BoardTools({ flipped, onFlip }: { flipped: boolean; onFlip: () => void }) {
  const contrast = useSyncExternalStore(subscribeBoardContrast, boardContrast, () => false);
  return (
    <div className={styles.tools} role="group" aria-label={messages.boardTools}>
      <button type="button" aria-pressed={flipped} onClick={onFlip}>
        <FlipVertical2 size={18} strokeWidth={1.75} aria-hidden="true" />
        {messages.boardFlip}
      </button>
      <button type="button" aria-pressed={contrast} onClick={() => setBoardContrast(!contrast)}>
        <Contrast size={18} strokeWidth={1.75} aria-hidden="true" />
        {messages.boardContrast}
      </button>
    </div>
  );
}
