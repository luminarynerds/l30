/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback } from 'react';
import { usePreferences } from '../contexts/PreferencesContext';

interface FocusSession {
  id: string;
  startTime: Date;
  duration: number;
  completed: boolean;
  breakTaken: boolean;
}

export function useFocusTimer() {
  const { preferences, updatePreferences } = usePreferences();
  const [timeRemaining, setTimeRemaining] = useState(preferences.focus_timer_duration * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [currentSession, setCurrentSession] = useState<FocusSession | null>(null);

  const startSession = useCallback(() => {
    if (!preferences.enable_focus_timer) return;

    const session: FocusSession = {
      id: Date.now().toString(),
      startTime: new Date(),
      duration: preferences.focus_timer_duration,
      completed: false,
      breakTaken: false,
    };
    setCurrentSession(session);
    setTimeRemaining(preferences.focus_timer_duration * 60);
    setIsRunning(true);
  }, [preferences.enable_focus_timer, preferences.focus_timer_duration]);

  const pauseSession = useCallback(() => {
    setIsRunning(false);
  }, []);

  const resumeSession = useCallback(() => {
    if (preferences.enable_focus_timer && currentSession) {
      setIsRunning(true);
    }
  }, [preferences.enable_focus_timer, currentSession]);

  const completeSession = useCallback(async () => {
    if (!currentSession) return;
    
    setIsRunning(false);
    const completed = { ...currentSession, completed: true };
    setSessions([...sessions, completed]);
    setCurrentSession(null);
    setTimeRemaining(preferences.focus_timer_duration * 60);
  }, [currentSession, sessions, preferences.focus_timer_duration]);

  const skipBreak = useCallback(async () => {
    if (!currentSession) return;
    
    const updated = { ...currentSession, breakTaken: true };
    setCurrentSession(updated);
    startSession();
  }, [currentSession, startSession]);

  useEffect(() => {
    if (!isRunning || timeRemaining <= 0) return;

    const interval = setInterval(() => {
      setTimeRemaining(prev => {
        const newTime = prev - 1;
        if (newTime <= 0) {
          setIsRunning(false);
          if (preferences.enable_break_reminders && currentSession) {
            // Trigger break reminder
          }
        }
        return newTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, timeRemaining, preferences.enable_break_reminders, currentSession]);

  return {
    timeRemaining,
    isRunning,
    currentSession,
    sessionsCompleted: sessions.filter(s => s.completed).length,
    focusEnabled: preferences.enable_focus_timer,
    focusDuration: preferences.focus_timer_duration,
    breakDuration: preferences.break_duration,
    breakRemindersEnabled: preferences.enable_break_reminders,
    startSession,
    pauseSession,
    resumeSession,
    completeSession,
    skipBreak,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    updateFocusSettings: async (settings: Partial<any>) => {
      await updatePreferences(settings);
    },
  };
}
