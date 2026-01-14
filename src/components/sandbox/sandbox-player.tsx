"use client";

import { useState } from "react";
import {
  SandpackProvider,
  SandpackLayout,
  SandpackCodeEditor,
  SandpackPreview,
  SandpackConsole,
  useSandpack,
} from "@codesandbox/sandpack-react";

// Inline theme definitions to avoid extra dependency
const githubLight = {
  colors: {
    surface1: "#ffffff",
    surface2: "#f6f8fa",
    surface3: "#f0f0f0",
    clickable: "#959da5",
    base: "#24292e",
    disabled: "#d1d5da",
    hover: "#24292e",
    accent: "#0366d6",
    error: "#d73a49",
    errorSurface: "#ffeef0",
  },
  syntax: {
    plain: "#24292e",
    comment: { color: "#6a737d", fontStyle: "italic" as const },
    keyword: "#d73a49",
    tag: "#22863a",
    punctuation: "#24292e",
    definition: "#6f42c1",
    property: "#005cc5",
    static: "#005cc5",
    string: "#032f62",
  },
  font: {
    body: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Ubuntu, "Helvetica Neue", Helvetica, sans-serif',
    mono: '"Fira Mono", "DejaVu Sans Mono", Menlo, Consolas, "Liberation Mono", Monaco, "Lucida Console", monospace',
    size: "13px",
    lineHeight: "20px",
  },
};

const dracula = {
  colors: {
    surface1: "#282a36",
    surface2: "#21222c",
    surface3: "#44475a",
    clickable: "#6272a4",
    base: "#f8f8f2",
    disabled: "#6272a4",
    hover: "#f8f8f2",
    accent: "#bd93f9",
    error: "#ff5555",
    errorSurface: "#44475a",
  },
  syntax: {
    plain: "#f8f8f2",
    comment: { color: "#6272a4", fontStyle: "italic" as const },
    keyword: "#ff79c6",
    tag: "#ff79c6",
    punctuation: "#f8f8f2",
    definition: "#50fa7b",
    property: "#66d9ef",
    static: "#bd93f9",
    string: "#f1fa8c",
  },
  font: {
    body: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Ubuntu, "Helvetica Neue", Helvetica, sans-serif',
    mono: '"Fira Mono", "DejaVu Sans Mono", Menlo, Consolas, "Liberation Mono", Monaco, "Lucida Console", monospace',
    size: "13px",
    lineHeight: "20px",
  },
};
import {
  Play,
  RotateCcw,
  Maximize2,
  Minimize2,
  Terminal,
  Eye,
  Code2,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface SandboxChallenge {
  title: string;
  description: string;
  starterCode: Record<string, string>;
  solution?: Record<string, string>;
  hints?: string[];
  validationRegex?: string;
}

export interface SandboxConfig {
  template?: "vanilla" | "vanilla-ts" | "react" | "react-ts" | "vue" | "svelte" | "angular" | "static";
  files?: Record<string, string>;
  challenge?: SandboxChallenge;
  readOnly?: boolean;
  showConsole?: boolean;
  showPreview?: boolean;
  theme?: "light" | "dark" | "auto";
  height?: number;
}

interface SandboxPlayerProps {
  config: SandboxConfig;
  lessonId: string;
  onComplete?: () => void;
}

function SandboxControls({
  onReset,
  isFullscreen,
  setIsFullscreen,
  showConsole,
  setShowConsole,
  activeTab,
  setActiveTab,
}: {
  onReset: () => void;
  isFullscreen: boolean;
  setIsFullscreen: (v: boolean) => void;
  showConsole: boolean;
  setShowConsole: (v: boolean) => void;
  activeTab: "preview" | "console";
  setActiveTab: (v: "preview" | "console") => void;
}) {
  const { sandpack } = useSandpack();

  return (
    <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/50">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => sandpack.runSandpack()}
          className="gap-1.5"
        >
          <Play className="h-3.5 w-3.5" />
          Run
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </Button>
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant={activeTab === "preview" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setActiveTab("preview")}
          className="gap-1.5"
        >
          <Eye className="h-3.5 w-3.5" />
          Preview
        </Button>
        <Button
          variant={activeTab === "console" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setActiveTab("console")}
          className="gap-1.5"
        >
          <Terminal className="h-3.5 w-3.5" />
          Console
        </Button>
        <div className="w-px h-4 bg-border mx-1" />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsFullscreen(!isFullscreen)}
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </Button>
      </div>
    </div>
  );
}

function ChallengeHeader({ challenge, isCompleted }: { challenge: SandboxChallenge; isCompleted: boolean }) {
  return (
    <Card className="mb-4">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          {isCompleted ? (
            <CheckCircle2 className="h-5 w-5 text-green-500" />
          ) : (
            <Sparkles className="h-5 w-5 text-amber-500" />
          )}
          {challenge.title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{challenge.description}</p>
        {challenge.hints && challenge.hints.length > 0 && (
          <details className="mt-3">
            <summary className="text-sm font-medium cursor-pointer hover:text-primary">
              Need a hint?
            </summary>
            <ul className="mt-2 space-y-1 text-sm text-muted-foreground list-disc list-inside">
              {challenge.hints.map((hint, i) => (
                <li key={i}>{hint}</li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  );
}

function SuccessMessage() {
  return (
    <div className="absolute inset-0 bg-green-500/10 backdrop-blur-sm flex items-center justify-center z-10 animate-in fade-in duration-300">
      <div className="bg-background border rounded-lg p-6 shadow-lg text-center max-w-sm">
        <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-3" />
        <h3 className="text-lg font-semibold mb-1">Nice work!</h3>
        <p className="text-sm text-muted-foreground">
          You completed the challenge. Feel free to keep experimenting!
        </p>
      </div>
    </div>
  );
}

export function SandboxPlayer({ config, lessonId, onComplete }: SandboxPlayerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showConsole, setShowConsole] = useState(config.showConsole ?? false);
  const [activeTab, setActiveTab] = useState<"preview" | "console">("preview");
  const [isCompleted, setIsCompleted] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [key, setKey] = useState(0);

  const template = config.template || "vanilla";
  const height = config.height || 400;

  const defaultFiles: Record<string, string> = config.challenge?.starterCode || config.files || {
    "/index.js": `// Start coding here!\nconsole.log("Hello, sandbox!");`,
  };

  const handleReset = () => {
    setKey((prev) => prev + 1);
    setIsCompleted(false);
    setShowSuccess(false);
  };

  const handleCodeChange = (code: string) => {
    if (config.challenge?.validationRegex && !isCompleted) {
      const regex = new RegExp(config.challenge.validationRegex);
      if (regex.test(code)) {
        setIsCompleted(true);
        setShowSuccess(true);
        onComplete?.();
        setTimeout(() => setShowSuccess(false), 3000);
      }
    }
  };

  const isDark = config.theme === "dark" ||
    (config.theme === "auto" && typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  return (
    <div className={cn(
      "rounded-lg border overflow-hidden bg-background",
      isFullscreen && "fixed inset-4 z-50 shadow-2xl"
    )}>
      {config.challenge && (
        <ChallengeHeader challenge={config.challenge} isCompleted={isCompleted} />
      )}

      <div className="relative" style={{ height: isFullscreen ? "calc(100vh - 2rem)" : height }}>
        {showSuccess && <SuccessMessage />}

        <SandpackProvider
          key={key}
          template={template}
          files={defaultFiles}
          theme={isDark ? dracula : githubLight}
          options={{
            autorun: true,
            autoReload: true,
            recompileMode: "delayed",
            recompileDelay: 500,
          }}
        >
          <div className="h-full flex flex-col">
            <SandboxControls
              onReset={handleReset}
              isFullscreen={isFullscreen}
              setIsFullscreen={setIsFullscreen}
              showConsole={showConsole}
              setShowConsole={setShowConsole}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
            />

            <SandpackLayout className="flex-1 !rounded-none !border-0">
              <SandpackCodeEditor
                showLineNumbers
                showInlineErrors
                wrapContent
                style={{ flex: 1, minWidth: 0 }}
              />
              {activeTab === "preview" ? (
                <SandpackPreview
                  showNavigator={false}
                  showRefreshButton={false}
                  style={{ flex: 1, minWidth: 0 }}
                />
              ) : (
                <SandpackConsole
                  style={{ flex: 1, minWidth: 0 }}
                  showHeader={false}
                />
              )}
            </SandpackLayout>
          </div>
        </SandpackProvider>
      </div>
    </div>
  );
}

export default SandboxPlayer;
