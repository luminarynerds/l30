"use client";

import { useState } from "react";
import { Clipboard, ClipboardCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

interface SessionPlanCopyButtonProps {
  text: string;
}

export function SessionPlanCopyButton({ text }: SessionPlanCopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleClick() {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="gap-1"
      onClick={handleClick}
    >
      {copied ? (
        <>
          <ClipboardCheck className="h-3.5 w-3.5" />
          <span>Copied session plan</span>
        </>
      ) : (
        <>
          <Clipboard className="h-3.5 w-3.5" />
          <span>Copy session plan</span>
        </>
      )}
    </Button>
  );
}

