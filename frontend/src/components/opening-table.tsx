import { useId } from "react";
import type { OpeningRow } from "@/lib/report-games";
import { messages } from "@/messages/en";
import styles from "./weakness-report.module.css";

/** WRP-01: how the player does in the openings they play most. */
export function OpeningTable({ rows }: { rows: readonly OpeningRow[] }) {
  const headingId = useId();
  return (
    <section>
      <h4 id={headingId}>{messages.openingsHeading}</h4>
      <div className={styles.scroll} role="region" aria-labelledby={headingId} tabIndex={0}>
        <table className={styles.table}>
          <caption>{messages.openingsCaption}</caption>
          <thead>
            <tr>
              <th scope="col">{messages.openingColumn}</th>
              <th scope="col">{messages.openingGames}</th>
              <th scope="col">{messages.openingResults}</th>
              <th scope="col">{messages.openingScore}</th>
              <th scope="col">{messages.openingBlunders}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                <td>{row.games}</td>
                <td>
                  {row.wins}, {row.draws}, {row.losses}
                </td>
                <td>{row.score}%</td>
                <td>{row.blunders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.note}>{messages.openingsNote}</p>
    </section>
  );
}
