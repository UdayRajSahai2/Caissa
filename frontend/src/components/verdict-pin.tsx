import { VERDICT_SYMBOL, type PinnedVerdict } from "@/lib/game-review";
import styles from "./verdict-pin.module.css";

/** A verdict as a shape, a chess mark, and a color (spec 14.2). Decorative: the word beside it carries the meaning. */
export function VerdictPin({ verdict, className = "" }: { verdict: PinnedVerdict; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`${styles.pin} ${styles[verdict]} ${className}`} aria-hidden="true">
      <PinShape verdict={verdict} />
      {verdict === "best" ? (
        <path d="M9 16.5l5 5 9.5-10.5" className={styles.tick} />
      ) : (
        <text x="16" y="16" dy=".36em" className={styles.mark}>
          {VERDICT_SYMBOL[verdict]}
        </text>
      )}
    </svg>
  );
}

function PinShape({ verdict }: { verdict: PinnedVerdict }) {
  switch (verdict) {
    case "blunder":
      return <path d="M10 1h12l9 9v12l-9 9H10l-9-9V10z" className={styles.shape} />;
    case "mistake":
      return <rect x="2" y="2" width="28" height="28" rx="7" className={styles.shape} />;
    case "inaccuracy":
      return <path d="M16 0l16 16-16 16L0 16z" className={styles.shape} />;
    case "best":
      return <circle cx="16" cy="16" r="15" className={styles.shape} />;
    default: {
      const missing: never = verdict;
      return missing;
    }
  }
}
