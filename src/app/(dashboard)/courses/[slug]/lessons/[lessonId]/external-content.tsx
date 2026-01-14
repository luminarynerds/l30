"use client";

import { useState } from "react";
import {
  ExternalLink,
  Globe,
  FileText,
  Video,
  Headphones,
  BookOpen,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ReactMarkdown from "react-markdown";

interface ExternalContentProps {
  externalUrl: string | null;
  content?: string | null;
  title: string;
  lessonId: string;
}

function getResourceIcon(url: string) {
  const lowerUrl = url.toLowerCase();
  if (lowerUrl.includes("youtube") || lowerUrl.includes("vimeo") || lowerUrl.includes("video")) {
    return Video;
  }
  if (lowerUrl.includes("podcast") || lowerUrl.includes("spotify") || lowerUrl.includes("audio")) {
    return Headphones;
  }
  if (lowerUrl.includes("pdf") || lowerUrl.includes("doc")) {
    return FileText;
  }
  if (lowerUrl.includes("book") || lowerUrl.includes("wiki") || lowerUrl.includes("article")) {
    return BookOpen;
  }
  return Globe;
}

function getDomainFromUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace("www.", "");
  } catch {
    return "External Resource";
  }
}

export function ExternalContent({
  externalUrl,
  content,
  title,
  lessonId,
}: ExternalContentProps) {
  const [hasVisited, setHasVisited] = useState(false);

  const handleOpenResource = () => {
    if (externalUrl) {
      window.open(externalUrl, "_blank", "noopener,noreferrer");
      setHasVisited(true);
    }
  };

  if (!externalUrl) {
    return (
      <div className="text-center py-12">
        <ExternalLink className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">External Resource Not Available</h3>
        <p className="text-muted-foreground">
          The external link for this lesson has not been configured yet.
        </p>
      </div>
    );
  }

  const ResourceIcon = getResourceIcon(externalUrl);
  const domain = getDomainFromUrl(externalUrl);

  return (
    <div className="space-y-6">
      {/* Resource Card */}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-8">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
              <ResourceIcon className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h3 className="text-xl font-semibold mb-1">{title}</h3>
              <p className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                <Globe className="h-3 w-3" />
                {domain}
              </p>
            </div>
            <Button size="lg" className="gap-2" onClick={handleOpenResource}>
              Open Resource
              <ArrowUpRight className="h-4 w-4" />
            </Button>
            {hasVisited && (
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm">
                <CheckCircle className="h-4 w-4" />
                Opened in new tab
              </div>
            )}
          </div>
        </div>
        <CardContent className="p-4 bg-muted/30">
          <div className="flex items-start gap-3 text-sm text-muted-foreground">
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
            <p>
              This resource opens in a new tab. After reviewing the content, return here to mark this lesson complete.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* URL Display */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0" />
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary hover:underline truncate flex-1"
              onClick={() => setHasVisited(true)}
            >
              {externalUrl}
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Additional Content/Instructions */}
      {content && (
        <Card>
          <CardContent className="p-6">
            <h4 className="font-semibold mb-4 flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              About This Resource
            </h4>
            <div className="prose prose-sm prose-neutral dark:prose-invert max-w-none">
              <ReactMarkdown>{content}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Learning Tips */}
      <Card className="bg-amber-50/50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800">
        <CardContent className="p-4">
          <h4 className="font-medium mb-2 text-amber-800 dark:text-amber-200">Tips for External Resources</h4>
          <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
            <li>- Take notes while reading or watching</li>
            <li>- Focus on key concepts relevant to this course</li>
            <li>- Return here when finished to continue learning</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
