"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
  Headphones,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { recordVideoProgress } from "@/app/actions/activity";

interface AudioPlayerProps {
  audioUrl: string | null;
  title: string;
  lessonId: string;
  transcript?: string | null;
  thumbnailUrl?: string | null;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function AudioPlayer({
  audioUrl,
  title,
  lessonId,
  transcript,
  thumbnailUrl,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showTranscript, setShowTranscript] = useState(false);
  const lastReportedMinute = useRef(0);

  const reportProgress = useCallback(async () => {
    const currentMinutes = Math.floor(currentTime / 60);
    const minutesToReport = currentMinutes - lastReportedMinute.current;
    if (minutesToReport > 0) {
      lastReportedMinute.current = currentMinutes;
      try {
        await recordVideoProgress(lessonId, minutesToReport);
      } catch {
        // Silently fail
      }
    }
  }, [lessonId, currentTime]);

  useEffect(() => {
    return () => {
      reportProgress();
    };
  }, [reportProgress]);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (value: number[]) => {
    if (audioRef.current) {
      audioRef.current.currentTime = value[0];
      setCurrentTime(value[0]);
    }
  };

  const handleVolumeChange = (value: number[]) => {
    const newVolume = value[0];
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const skip = (seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(
        0,
        Math.min(duration, currentTime + seconds)
      );
    }
  };

  const changePlaybackRate = () => {
    const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const currentIndex = rates.indexOf(playbackRate);
    const nextRate = rates[(currentIndex + 1) % rates.length];
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  if (!audioUrl) {
    return (
      <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl p-8 flex flex-col items-center justify-center min-h-[300px]">
        <Headphones className="h-16 w-16 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Audio Not Available</h3>
        <p className="text-muted-foreground text-sm text-center">
          The audio for this lesson has not been uploaded yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Audio Player Card */}
      <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl p-6">
        {/* Thumbnail/Visualization */}
        <div className="flex items-center gap-6 mb-6">
          {thumbnailUrl ? (
            <div className="relative w-24 h-24 rounded-lg overflow-hidden">
              <Image
                src={thumbnailUrl}
                alt={title}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          ) : (
            <div className="w-24 h-24 rounded-lg bg-primary/20 flex items-center justify-center">
              <Headphones className="h-10 w-10 text-primary" />
            </div>
          )}
          <div className="flex-1">
            <h3 className="text-lg font-semibold mb-1">{title}</h3>
            <p className="text-sm text-muted-foreground">
              {formatTime(duration)} total
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2 mb-4">
          <Slider
            value={[currentTime]}
            max={duration || 100}
            step={1}
            onValueChange={handleSeek}
            className="cursor-pointer"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => skip(-15)}
            title="Rewind 15s"
          >
            <SkipBack className="h-5 w-5" />
          </Button>

          <Button
            size="lg"
            className="h-14 w-14 rounded-full"
            onClick={togglePlay}
          >
            {isPlaying ? (
              <Pause className="h-6 w-6" />
            ) : (
              <Play className="h-6 w-6 ml-1" />
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => skip(15)}
            title="Forward 15s"
          >
            <SkipForward className="h-5 w-5" />
          </Button>
        </div>

        {/* Secondary Controls */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/50">
          {/* Volume */}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleMute}>
              {isMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </Button>
            <Slider
              value={[isMuted ? 0 : volume]}
              max={1}
              step={0.1}
              onValueChange={handleVolumeChange}
              className="w-24"
            />
          </div>

          {/* Playback Speed */}
          <Button
            variant="outline"
            size="sm"
            onClick={changePlaybackRate}
            className="text-xs"
          >
            {playbackRate}x
          </Button>

          {/* Transcript Toggle */}
          {transcript && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowTranscript(!showTranscript)}
              className={cn(showTranscript && "bg-primary/10")}
            >
              <FileText className="h-4 w-4 mr-2" />
              Transcript
            </Button>
          )}
        </div>
      </div>

      {/* Transcript */}
      {showTranscript && transcript && (
        <div className="prose prose-sm prose-neutral dark:prose-invert max-w-none p-4 bg-muted/30 rounded-lg max-h-96 overflow-y-auto">
          <h4 className="font-semibold mb-2">Transcript</h4>
          <p className="whitespace-pre-wrap">{transcript}</p>
        </div>
      )}

      {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => {
          setIsPlaying(false);
          reportProgress();
        }}
      />
    </div>
  );
}
