"use client";

import { useRef, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { Bold, Italic, Heading2, Link, List, Code } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

type MarkdownAction = {
  icon: React.ReactNode;
  label: string;
  prefix: string;
  suffix: string;
  placeholder: string;
};

const toolbarActions: MarkdownAction[] = [
  {
    icon: <Bold className="h-4 w-4" />,
    label: "Bold",
    prefix: "**",
    suffix: "**",
    placeholder: "bold text",
  },
  {
    icon: <Italic className="h-4 w-4" />,
    label: "Italic",
    prefix: "*",
    suffix: "*",
    placeholder: "italic text",
  },
  {
    icon: <Heading2 className="h-4 w-4" />,
    label: "Heading",
    prefix: "## ",
    suffix: "",
    placeholder: "Heading",
  },
  {
    icon: <Link className="h-4 w-4" />,
    label: "Link",
    prefix: "[",
    suffix: "](url)",
    placeholder: "link text",
  },
  {
    icon: <List className="h-4 w-4" />,
    label: "List",
    prefix: "- ",
    suffix: "",
    placeholder: "list item",
  },
  {
    icon: <Code className="h-4 w-4" />,
    label: "Code",
    prefix: "```\n",
    suffix: "\n```",
    placeholder: "code",
  },
];

export function MarkdownEditor({ value, onChange, placeholder }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertMarkdown = useCallback(
    (action: MarkdownAction) => {
      const textarea = textareaRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = value.substring(start, end);
      const textToInsert = selectedText || action.placeholder;

      const newValue =
        value.substring(0, start) +
        action.prefix +
        textToInsert +
        action.suffix +
        value.substring(end);

      onChange(newValue);

      requestAnimationFrame(() => {
        textarea.focus();
        const newCursorPos = start + action.prefix.length;
        const newSelectionEnd = newCursorPos + textToInsert.length;
        textarea.setSelectionRange(newCursorPos, newSelectionEnd);
      });
    },
    [value, onChange]
  );

  return (
    <div className="border border-input rounded-md overflow-hidden">
      <div className="flex items-center gap-1 p-2 border-b border-input bg-muted/30">
        {toolbarActions.map((action) => (
          <Button
            key={action.label}
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => insertMarkdown(action)}
            title={action.label}
          >
            {action.icon}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-2 min-h-[400px]">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            "w-full h-full min-h-[400px] p-4 resize-none",
            "bg-transparent text-sm font-mono",
            "border-r border-input",
            "placeholder:text-muted-foreground",
            "focus:outline-none focus:ring-0"
          )}
        />

        <div className="p-4 overflow-auto bg-muted/10">
          <div className="prose prose-neutral dark:prose-invert prose-sm max-w-none">
            {value ? (
              <ReactMarkdown>{value}</ReactMarkdown>
            ) : (
              <p className="text-muted-foreground italic">Preview will appear here...</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
