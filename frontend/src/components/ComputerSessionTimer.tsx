/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/** React component for displaying session timer with warnings. */

import { useEffect, useState } from "react";
import { ComputerSession } from "../types/computer";
import { Clock, AlertTriangle, Zap } from "lucide-react";

interface ComputerSessionTimerProps {
  session: ComputerSession;
  onExtensionRequest?: () => void;
  onLogoff?: () => void;
}

export function ComputerSessionTimer({
  session,
  onExtensionRequest,
  onLogoff,
}: ComputerSessionTimerProps) {
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [isWarning, setIsWarning] = useState(false);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date().getTime();
      const endTime = new Date(session.session_end_time).getTime();
      const remaining = Math.max(0, endTime - now);

      setTimeRemaining(remaining);
      setIsWarning(remaining < 5 * 60 * 1000); // Less than 5 minutes
      setIsExpired(remaining === 0);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [session.session_end_time]);

  const formatTime = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const getProgressPercentage = (): number => {
    const totalTime = new Date(session.session_end_time).getTime() -
      new Date(session.session_start_time).getTime();
    const elapsed = totalTime - timeRemaining;
    return (elapsed / totalTime) * 100;
  };

  const bgColor = isExpired
    ? "bg-status-danger-50 dark:bg-status-danger-900/20"
    : isWarning
      ? "bg-status-warning-50 dark:bg-status-warning-900/20"
      : "bg-earth-50 dark:bg-earth-800/20";
  const borderColor = isExpired
    ? "border-status-danger-200 dark:border-status-danger-800"
    : isWarning
      ? "border-status-warning-200 dark:border-status-warning-800"
      : "border-lsc-border dark:border-earth-700";
  const textColor = isExpired
    ? "text-status-danger-700 dark:text-status-danger-300"
    : isWarning
      ? "text-status-warning-700 dark:text-status-warning-300"
      : "text-lsc-rose dark:text-lsc-rose-light";

  return (
    <div className={`${bgColor} border ${borderColor} rounded-lg p-6`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Clock className={`w-5 h-5 ${textColor}`} />
        <h3 className={`font-semibold ${textColor}`}>Session Time</h3>
      </div>

      {/* Warning Message */}
      {isWarning && !isExpired && (
        <div className="flex items-center gap-2 mb-3 p-3 bg-status-warning-100 dark:bg-status-warning-900/30 rounded border border-status-warning-300 dark:border-status-warning-700">
          <AlertTriangle className="w-4 h-4 text-status-warning-700 dark:text-status-warning-300" />
          <span className="text-sm text-status-warning-700 dark:text-status-warning-300">
            5 minutes remaining! Consider extending your session.
          </span>
        </div>
      )}

      {isExpired && (
        <div className="flex items-center gap-2 mb-3 p-3 bg-status-danger-100 dark:bg-status-danger-900/30 rounded border border-status-danger-300 dark:border-status-danger-700">
          <AlertTriangle className="w-4 h-4 text-status-danger-700 dark:text-status-danger-300" />
          <span className="text-sm text-status-danger-700 dark:text-status-danger-300">
            Your session has expired. Please log off.
          </span>
        </div>
      )}

      {/* Time Display */}
      <div className="text-center mb-4">
        <div className={`text-4xl font-mono font-bold ${textColor}`}>
          {formatTime(timeRemaining)}
        </div>
        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">Time remaining</p>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-2 mb-4 overflow-hidden">
        <div
          className={`h-full ${isExpired ? "bg-status-danger-500" : isWarning ? "bg-status-warning-500" : "bg-earth-500"} rounded-full transition-all`}
          style={{ width: `${Math.min(100, getProgressPercentage())}%` }}
        />
      </div>

      {/* Session Details */}
      <div className="grid grid-cols-2 gap-2 text-sm mb-4">
        <div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Started</p>
          <p className="text-lsc-dark dark:text-lsc-cream">
            {new Date(session.session_start_time).toLocaleTimeString()}
          </p>
        </div>
        <div>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Ends</p>
          <p className="text-lsc-dark dark:text-lsc-cream">
            {new Date(session.session_end_time).toLocaleTimeString()}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      {!isExpired && (
        <div className="flex gap-2">
          {onExtensionRequest && (
            <button
              onClick={onExtensionRequest}
              className="flex-1 flex items-center justify-center gap-2 bg-status-success-600 hover:bg-status-success-700 text-white font-medium py-2 rounded-lg transition-colors"
            >
              <Zap className="w-4 h-4" />
              Extend Session
            </button>
          )}
          {onLogoff && (
            <button
              onClick={onLogoff}
              className="flex-1 bg-earth-600 hover:bg-earth-700 text-white font-medium py-2 rounded-lg transition-colors"
            >
              Log Off
            </button>
          )}
        </div>
      )}

      {isExpired && onLogoff && (
        <button
          onClick={onLogoff}
          className="w-full bg-status-danger-600 hover:bg-status-danger-700 text-white font-medium py-2 rounded-lg transition-colors"
        >
          Log Off Now
        </button>
      )}
    </div>
  );
}
