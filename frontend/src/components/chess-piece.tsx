import styles from "./chess-piece.module.css";

const KINDS = new Set(["K", "Q", "R", "B", "N", "P"]);

export function pieceSrc(code: string): string | null {
  const kind = code.toUpperCase();
  if (!KINDS.has(kind)) {
    return null;
  }
  const file = `${code === kind ? "w" : "b"}${kind}`;
  return `/pieces/staunty/${file}.svg`;
}

export function ChessPiece({ code }: { code: string }) {
  const src = pieceSrc(code);
  if (!src) {
    return null;
  }
  // eslint-disable-next-line @next/next/no-img-element -- 12 small local SVGs; the optimizer does not handle SVG.
  return <img className={`${styles.piece} ${code === code.toUpperCase() ? styles.white : styles.black}`} src={src} alt="" draggable={false} />;
}
