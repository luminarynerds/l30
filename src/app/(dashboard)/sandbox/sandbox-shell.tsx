"use client";

import { SandboxPlayground } from "./sandbox-playground";

export function SandboxShell() {
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground max-w-2xl">
        Start with one tiny change. For example, find the main heading in the
        code and change the text to your name. The preview on the right will
        update automatically.
      </p>
      <SandboxPlayground initialTemplate="static" simple />
    </div>
  );
}
