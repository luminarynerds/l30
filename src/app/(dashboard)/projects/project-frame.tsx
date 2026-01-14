"use client";

import { useState } from "react";

interface ProjectFrameProps {
  src: string;
  title: string;
}

export function ProjectFrame({ src, title }: ProjectFrameProps) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  const isLocal =
    src.startsWith("http://localhost") ||
    src.startsWith("http://127.0.0.1") ||
    src.startsWith("https://localhost") ||
    src.startsWith("https://127.0.0.1");

  if (errored) {
    return (
      <div className="mt-4 space-y-2 text-[11px] text-muted-foreground">
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3">
          <p className="font-medium text-destructive mb-1">
            Could not load embedded app.
          </p>
          <p>
            {isLocal
              ? "If you're running this locally, make sure the project's dev server is running (see the local dev command above), then refresh this page."
              : "Check that the hosted frame URL is correct and accessible from this browser."}
          </p>
          <p className="mt-1 break-all">{src}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-2">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Embedded preview</span>
        <span>
          Source:{" "}
          {isLocal ? "localhost (dev server)" : "hosted URL (frameUrl)"}
        </span>
      </div>
      <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border bg-muted">
        {!loaded && (
          <div className="flex h-full w-full items-center justify-center text-[11px] text-muted-foreground">
            Loading…
          </div>
        )}
        <iframe
          src={src}
          title={title}
          className="h-full w-full border-0"
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
        />
      </div>
    </div>
  );
}

