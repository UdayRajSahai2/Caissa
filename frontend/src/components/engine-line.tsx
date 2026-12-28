"use client";

import { moveLabel, type LineMove } from "@/lib/review";
import { messages } from "@/messages/en";
import styles from "./engine-line.module.css";

/** PUZ-05: how the engine plays on. Each move is a button that shows its position on the board. */
export function EngineLine({
  line,
  ply,
  step,
  onStep,
}: {
  line: readonly LineMove[];
  /** The ply of the first move, for numbering. */
  ply: number;
  /** Which move is on the board, counted from 1. */
  step: number;
  onStep: (step: number) => void;
}) {
  return (
    <div className={styles.line}>
      <p id={`line-${ply}`}>{messages.puzzleLine}</p>
      <ol aria-labelledby={`line-${ply}`}>
        {line.map((move, index) => {
          const showNumber = index === 0 || (ply + index) % 2 === 1;
          return (
            <li key={index}>
              <button
                type="button"
                aria-label={moveLabel(ply + index, move.san)}
                aria-current={step === index + 1 ? "step" : undefined}
                onClick={() => onStep(index + 1)}
              >
                {showNumber ? moveLabel(ply + index, move.san) : move.san}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
