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
    ? "bg-red-50 dark:bg-red-900/20"
    : isWarning
      ? "bg-yellow-50 dark:bg-yellow-900/20"
      : "bg-earth-50 dark:bg-earth-800/20";
  const borderColor = isExpired
    ? "border-red-200 dark:border-red-800"
    : isWarning
      ? "border-yellow-200 dark:border-yellow-800"
      : "border-lsc-border dark:border-earth-700";
  const textColor = isExpired
    ? "text-red-700 dark:text-red-300"
    : isWarning
      ? "text-yellow-700 dark:text-yellow-300"
      : "text-lsc-orange dark:text-lsc-orange-light";

  return (
    <div className={`${bgColor} border ${borderColor} rounded-lg p-6`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Clock className={`w-5 h-5 ${textColor}`} />
        <h3 className={`font-semibold ${textColor}`}>Session Time</h3>
      </div>

      {/* Warning Message */}
      {isWarning && !isExpired && (
        <div className="flex items-center gap-2 mb-3 p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded border border-yellow-300 dark:border-yellow-700">
          <AlertTriangle className="w-4 h-4 text-yellow-700 dark:text-yellow-300" />
          <span className="text-sm text-yellow-700 dark:text-yellow-300">
            5 minutes remaining! Consider extending your session.
          </span>
        </div>
      )}

      {isExpired && (
        <div className="flex items-center gap-2 mb-3 p-3 bg-red-100 dark:bg-red-900/30 rounded border border-red-300 dark:border-red-700">
          <AlertTriangle className="w-4 h-4 text-red-700 dark:text-red-300" />
          <span className="text-sm text-red-700 dark:text-red-300">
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
          className={`h-full ${isExpired ? "bg-red-500" : isWarning ? "bg-yellow-500" : "bg-earth-500"} rounded-full transition-all`}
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
              className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-medium py-2 rounded-lg transition-colors"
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
          className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 rounded-lg transition-colors"
        >
          Log Off Now
        </button>
      )}
    </div>
  );
}
