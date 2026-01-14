"use client";

import { useState, lazy, Suspense } from "react";
import {
  Puzzle,
  ExternalLink,
  Maximize2,
  Minimize2,
  RefreshCw,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ReactMarkdown from "react-markdown";
import type { SandboxConfig } from "@/components/sandbox/sandbox-player";

const SandboxPlayer = lazy(() => import("@/components/sandbox/sandbox-player"));

function SandboxSkeleton() {
  return (
    <div className="rounded-lg border overflow-hidden bg-background">
      <div className="p-4 min-h-[400px] animate-pulse bg-muted/30 flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Loading sandbox...</span>
        </div>
      </div>
    </div>
  );
}

interface InteractiveConfig {
  type?: "iframe" | "sandbox" | "codepen" | "codesandbox" | "stackblitz" | "replit";
  url?: string;
  height?: number;
  instructions?: string;
  allowFullscreen?: boolean;
  sandbox?: string;
  // Sandpack-specific config
  sandboxConfig?: SandboxConfig;
}

interface InteractiveContentProps {
  interactiveConfig: unknown;
  content?: string | null;
  lessonId: string;
}

function parseConfig(config: unknown): InteractiveConfig {
  if (!config) return {};
  try {
    return typeof config === "object" ? (config as InteractiveConfig) : JSON.parse(String(config));
  } catch {
    return {};
  }
}

function getEmbedUrl(config: InteractiveConfig): string | null {
  if (!config.url) return null;

  const url = config.url;

  switch (config.type) {
    case "codepen":
      // Convert codepen.io/user/pen/id to embed URL
      if (url.includes("codepen.io")) {
        return url.replace("/pen/", "/embed/") + "?default-tab=result";
      }
      return url;

    case "codesandbox":
      // Ensure embed URL format
      if (url.includes("codesandbox.io") && !url.includes("/embed/")) {
        return url.replace("codesandbox.io/s/", "codesandbox.io/embed/");
      }
      return url;

    case "stackblitz":
      // Ensure embed URL format
      if (url.includes("stackblitz.com") && !url.includes("/embed/")) {
        return url.replace("stackblitz.com/edit/", "stackblitz.com/embed/");
      }
      return url;

    case "replit":
      // Ensure embed URL format
      if (url.includes("replit.com") && !url.includes("?embed=true")) {
        return url + (url.includes("?") ? "&" : "?") + "embed=true";
      }
      return url;

    default:
      return url;
  }
}

export function InteractiveContent({
  interactiveConfig,
  content,
  lessonId,
}: InteractiveContentProps) {
  const config = parseConfig(interactiveConfig);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const embedUrl = getEmbedUrl(config);
  const height = config.height || 500;

  const handleRefresh = () => {
    setIframeKey((prev) => prev + 1);
    setIsLoading(true);
    setHasError(false);
  };

  const handleOpenExternal = () => {
    if (config.url) {
      window.open(config.url, "_blank", "noopener,noreferrer");
    }
  };

  // Render Sandpack sandbox if type is "sandbox"
  if (config.type === "sandbox" && config.sandboxConfig) {
    return (
      <div className="space-y-6">
        {/* Instructions */}
        {(config.instructions || content) && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Puzzle className="h-5 w-5" />
                Instructions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm prose-neutral dark:prose-invert max-w-none">
                <ReactMarkdown>{config.instructions || content || ""}</ReactMarkdown>
              </div>
            </CardContent>
          </Card>
        )}
        <Suspense fallback={<SandboxSkeleton />}>
          <SandboxPlayer config={config.sandboxConfig} lessonId={lessonId} />
        </Suspense>
      </div>
    );
  }

  if (!embedUrl && !content && !config.sandboxConfig) {
    return (
      <div className="text-center py-12">
        <Puzzle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Interactive Content Coming Soon</h3>
        <p className="text-muted-foreground">
          This interactive exercise has not been set up yet. Mark this lesson complete to continue.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Instructions */}
      {(config.instructions || content) && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Puzzle className="h-5 w-5" />
              Instructions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm prose-neutral dark:prose-invert max-w-none">
              <ReactMarkdown>{config.instructions || content || ""}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Interactive Embed */}
      {embedUrl && (
        <div className={isFullscreen ? "fixed inset-0 z-50 bg-background p-4" : ""}>
          {/* Controls */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Puzzle className="h-4 w-4" />
              <span>Interactive Exercise</span>
              {config.type && (
                <span className="px-2 py-0.5 bg-muted rounded text-xs uppercase">
                  {config.type}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={handleRefresh}>
                <RefreshCw className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={handleOpenExternal}>
                <ExternalLink className="h-4 w-4" />
              </Button>
              {config.allowFullscreen !== false && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsFullscreen(!isFullscreen)}
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </Button>
              )}
            </div>
          </div>

          {/* Iframe Container */}
          <div
            className="relative rounded-lg overflow-hidden border bg-muted"
            style={{ height: isFullscreen ? "calc(100vh - 100px)" : height }}
          >
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-muted">
                <div className="flex flex-col items-center gap-2">
                  <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm text-muted-foreground">Loading...</span>
                </div>
              </div>
            )}
            {hasError && (
              <div className="absolute inset-0 flex items-center justify-center bg-muted">
                <div className="flex flex-col items-center gap-4 text-center p-4">
                  <AlertCircle className="h-12 w-12 text-destructive" />
                  <div>
                    <p className="font-medium">Failed to load interactive content</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Try refreshing or opening in a new tab
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={handleRefresh}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Retry
                    </Button>
                    <Button onClick={handleOpenExternal}>
                      <ExternalLink className="h-4 w-4 mr-2" />
                      Open External
                    </Button>
                  </div>
                </div>
              </div>
            )}
            <iframe
              key={iframeKey}
              src={embedUrl}
              className="w-full h-full border-0"
              sandbox={config.sandbox || "allow-scripts allow-same-origin allow-forms allow-popups allow-modals"}
              allow="accelerometer; camera; encrypted-media; geolocation; gyroscope; microphone; midi"
              allowFullScreen
              onLoad={() => setIsLoading(false)}
              onError={() => {
                setIsLoading(false);
                setHasError(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Fallback for non-embed content */}
      {!embedUrl && content && (
        <Card>
          <CardContent className="p-6">
            <div className="prose prose-neutral dark:prose-invert max-w-none">
              <ReactMarkdown>{content}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
