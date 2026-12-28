import { useId } from "react";
import type { Trend } from "@/lib/report-games";
import { fill } from "@/lib/fill";
import { trendDates, trendSentence } from "@/lib/weakness-copy";
import { messages } from "@/messages/en";
import styles from "./trend-chart.module.css";

/** WRP-04: blunders per game over time. A real list, so the numbers are read out, not only drawn. */
export function TrendChart({ trend }: { trend: Trend }) {
  const headingId = useId();
  const peak = Math.max(...trend.groups.map((group) => group.perGame), 0.1);
  return (
    <section aria-labelledby={headingId}>
      <h4 id={headingId}>{messages.trendHeading}</h4>
      <p className={styles.answer}>{trendSentence(trend)}</p>
      <ol className={styles.rows}>
        {trend.groups.map((group, index) => (
          <li key={index}>
            <span className={styles.dates}>{trendDates(group)}</span>
            <span className={styles.track}>
              <span className={styles.bar} style={{ ["--share" as string]: String((group.perGame / peak) * 100) }} />
              <span className={styles.value}>{group.perGame}</span>
            </span>
            <span className={styles.games}>{fill(messages.trendGames, { games: group.games })}</span>
          </li>
        ))}
      </ol>
      <p className={styles.note}>{messages.trendNote}</p>
    </section>
  );
}
