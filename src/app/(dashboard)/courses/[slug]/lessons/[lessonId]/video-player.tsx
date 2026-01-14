"use client";

import { useEffect, useRef, useCallback } from "react";
import { Play } from "lucide-react";
import { recordVideoProgress } from "@/app/actions/activity";

interface VideoPlayerProps {
  videoUrl: string | null;
  title: string;
  lessonId: string;
}

export function VideoPlayer({ videoUrl, title, lessonId }: VideoPlayerProps) {
  const secondsWatched = useRef(0);
  const lastReportedMinute = useRef(0);

  const reportProgress = useCallback(async () => {
    const currentMinutes = Math.floor(secondsWatched.current / 60);
    const minutesToReport = currentMinutes - lastReportedMinute.current;
    if (minutesToReport > 0) {
      lastReportedMinute.current = currentMinutes;
      try {
        await recordVideoProgress(lessonId, minutesToReport);
      } catch {
        // Silently fail - don't interrupt user experience
      }
    }
  }, [lessonId]);

  useEffect(() => {
    if (!videoUrl) return;

    const interval = setInterval(() => {
      secondsWatched.current += 1;
      if (secondsWatched.current % 60 === 0) {
        reportProgress();
      }
    }, 1000);

    return () => {
      clearInterval(interval);
      reportProgress();
    };
  }, [videoUrl, reportProgress]);
  if (!videoUrl) {
    return (
      <div className="aspect-video bg-muted rounded-lg flex flex-col items-center justify-center">
        <Play className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Video Not Available</h3>
        <p className="text-muted-foreground text-sm">
          The video for this lesson has not been uploaded yet.
        </p>
      </div>
    );
  }

  const isCloudflareStream = videoUrl.includes("cloudflarestream.com") || videoUrl.includes("videodelivery.net");

  if (isCloudflareStream) {
    const videoId = videoUrl.split("/").pop()?.replace(/\.(mp4|m3u8).*$/, "");
    return (
      <div className="aspect-video bg-black rounded-lg overflow-hidden">
        <iframe
          src={`https://iframe.videodelivery.net/${videoId}?poster=https://videodelivery.net/${videoId}/thumbnails/thumbnail.jpg`}
          className="w-full h-full border-0"
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          title={title}
        />
      </div>
    );
  }

  return (
    <div className="aspect-video bg-black rounded-lg overflow-hidden">
      <iframe
        src={videoUrl}
        className="w-full h-full border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        title={title}
      />
    </div>
  );
}
