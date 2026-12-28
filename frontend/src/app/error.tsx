"use client";

import Link from "next/link";
import { Button } from "@/components/button";
import { messages } from "@/messages/en";

/** Any page that throws lands here, inside the normal header and footer. The error itself is never shown. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <article className="shell prose page-pad" role="alert">
      <h1>{messages.errorTitle}</h1>
      <p>{messages.errorBody}</p>
      <Button onClick={reset}>{messages.errorRetry}</Button>
      <p>
        <Link href="/">{messages.notFoundHome}</Link>
      </p>
    </article>
  );
}
