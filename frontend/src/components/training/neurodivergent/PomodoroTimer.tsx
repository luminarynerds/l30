/**
 * Pomodoro Timer Component
 * Helps with focus and attention management
 */
import { useState, useEffect, useRef } from 'react';
import { Timer, Play, Pause, RotateCcw, Coffee } from 'lucide-react';

interface PomodoroTimerProps {
  enabled: boolean;
  workMinutes?: number;
  breakMinutes?: number;
  onComplete?: () => void;
}

export function PomodoroTimer({
  enabled,
  workMinutes = 25,
  breakMinutes = 5,
  onComplete,
}: PomodoroTimerProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(workMinutes * 60);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isRunning && secondsLeft > 0) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            if (!isBreak) {
              setIsBreak(true);
              return breakMinutes * 60;
            } else {
              setIsBreak(false);
              onComplete?.();
              return workMinutes * 60;
            }
          }
          return prev - 1;
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, secondsLeft, isBreak, workMinutes, breakMinutes, onComplete]);

  const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const reset = () => {
    setIsRunning(false);
    setIsBreak(false);
    setSecondsLeft(workMinutes * 60);
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  if (!enabled) return null;

  const progress = isBreak
    ? ((breakMinutes * 60 - secondsLeft) / (breakMinutes * 60)) * 100
    : ((workMinutes * 60 - secondsLeft) / (workMinutes * 60)) * 100;

  return (
    <div className="fixed bottom-20 sm:bottom-4 left-2 sm:left-4 z-40 bg-brand-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl shadow-lg p-4 min-w-[200px]">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {isBreak ? (
            <Coffee aria-hidden="true" className="w-4 h-4 text-brand-accent" />
          ) : (
            <Timer aria-hidden="true" className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" />
          )}
          <span className="text-sm font-medium text-brand-dark dark:text-brand-cream">
            {isBreak ? 'Break Time' : 'Focus Time'}
          </span>
        </div>
        <button onClick={reset} className="text-brand-dark/70 dark:text-brand-cream/70 hover:text-brand-dark dark:hover:text-brand-cream" aria-label="Reset">
          <RotateCcw aria-hidden="true" className="w-4 h-4" />
        </button>
      </div>

      <div className="text-center mb-3">
        <div className="text-3xl font-mono font-bold text-brand-dark dark:text-brand-cream">
          {formatTime(secondsLeft)}
        </div>
      </div>

      <div className="w-full bg-brand-cream dark:bg-brand-surface rounded-full h-2 mb-3">
        <div className={`h-2 rounded-full transition-all duration-1000 ${isBreak ? 'bg-brand-accent' : 'bg-brand-accent'}`} style={{ width: `${progress}%` }} />
      </div>

      <button
        onClick={() => setIsRunning(!isRunning)}
        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl hover:bg-brand-accent transition-colors"
      >
        {isRunning ? <><Pause aria-hidden="true" className="w-4 h-4" /><span>Pause</span></> : <><Play aria-hidden="true" className="w-4 h-4" /><span>Start</span></>}
      </button>

      {secondsLeft === 0 && !isBreak && (
        <div className="mt-3 p-2 bg-brand-cream dark:bg-brand-dark/30 border border-brand-border dark:border-earth-700 rounded-xl text-brand-dark dark:text-brand-accent-light/50 text-sm text-center">
          Time for a break! Great work!
        </div>
      )}
    </div>
  );
}
