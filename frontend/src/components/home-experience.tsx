import { Activity, GraduationCap, Grid3x3, Lock, Puzzle, type LucideIcon } from "lucide-react";
import { ReviewBoard, type BoardArrow } from "@/components/review-board";
import { UsernameForm } from "@/components/username-form";
import { messages } from "@/messages/en";
import styles from "./home-experience.module.css";

/** 1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6: a real lost position, drawn with the same board the reviews use. */
const HERO_FEN = "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3";
const HERO_ARROWS: readonly BoardArrow[] = [
  { uci: "g8f6", tone: "blunder", pin: "blunder" },
  { uci: "g7g6", tone: "best", pin: "best" },
];

const FEATURES: readonly { title: string; body: string; Icon: LucideIcon }[] = [
  { title: messages.heatmapTitle, body: messages.heatmapBody, Icon: Grid3x3 },
  { title: messages.reportTitle, body: messages.reportBody, Icon: Activity },
  { title: messages.puzzleTitle, body: messages.puzzleBody, Icon: Puzzle },
  { title: messages.lessonsTitle, body: messages.lessonsBody, Icon: GraduationCap },
];

/** Landing (Section 14.8): one lost position, one search, four plain feature blurbs. */
export function HomeExperience() {
  return (
    <>
      <section aria-labelledby="home-title">
        <div className={`shell ${styles.heroInner}`}>
          <div className={styles.intro}>
            <h1 id="home-title">{messages.homeTitle}</h1>
            <p className={styles.lead}>{messages.homeLead}</p>
            <UsernameForm />
            <p className={styles.note}>
              <Lock size={16} strokeWidth={1.75} aria-hidden="true" />
              {messages.homeNote}
            </p>
          </div>
          <figure className={styles.position}>
            <div role="img" aria-label={messages.heroAlt}>
              <ReviewBoard fen={HERO_FEN} orientation="white" arrows={HERO_ARROWS} label={messages.heroAlt} />
            </div>
            <figcaption>{messages.heroCaption}</figcaption>
          </figure>
        </div>
      </section>
      <section className={`shell ${styles.features}`} aria-labelledby="features-heading">
        <h2 id="features-heading">{messages.featuresHeading}</h2>
        <ul className={styles.featureList}>
          {FEATURES.map(({ title, body, Icon }) => (
            <li key={title} className={styles.feature}>
              <Icon size={32} strokeWidth={1.75} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
