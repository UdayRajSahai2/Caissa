"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/button";
import { TextField } from "@/components/text-field";
import { parseTypedMove } from "@/lib/legal-moves";
import { messages } from "@/messages/en";
import styles from "./move-input.module.css";

/** A11-06: type a move instead of using the board. Folded away until it is wanted. */
export function MoveInput({ fen, onMove }: { fen: string; onMove: (from: string, to: string) => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  function submit(event: FormEvent) {
    event.preventDefault();
    const typed = parseTypedMove(fen, text);
    if (typed.kind !== "move") {
      setError(typed.kind === "ambiguous" ? messages.moveInputAmbiguous : messages.moveInputIllegal);
      return;
    }
    setText("");
    setError(null);
    onMove(typed.move.from, typed.move.to);
  }

  return (
    <details className={styles.details}>
      <summary>{messages.moveInputSummary}</summary>
      <form className={styles.form} onSubmit={submit} noValidate>
        <TextField
          id={id}
          name="move"
          label={messages.moveInputLabel}
          hint={messages.moveInputHint}
          value={text}
          error={error}
          onChange={(value) => {
            setText(value);
            setError(null);
          }}
        />
        <Button type="submit" variant="secondary">
          {messages.moveInputPlay}
        </Button>
      </form>
    </details>
  );
}
