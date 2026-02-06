/**
 * Voice Control Indicator Component
 *
 * Displays the current voice control status and provides
 * controls for managing voice recognition.
 */

import { useState, useEffect } from 'react';
import FocusTrap from 'focus-trap-react';
import { Mic, MicOff, HelpCircle, X } from 'lucide-react';
import { useVoiceControl } from '../hooks/useVoiceControl';
import { useAccessibility } from '../hooks/useAccessibility';

export function VoiceControlIndicator() {
  const { settings } = useAccessibility();
  const {
    isListening,
    isSupported,
    lastCommand,
    error,
    toggleListening,
    getCommands,
  } = useVoiceControl({
    enabled: settings.voiceControlEnabled,
    language: settings.voiceControlLanguage || settings.language,
    continuous: settings.voiceControlContinuous,
  });

  const [showHelp, setShowHelp] = useState(false);

  // Handle Escape key for help modal
  useEffect(() => {
    if (!showHelp) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowHelp(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showHelp]);

  // Lock body scroll when help modal is open
  useEffect(() => {
    if (showHelp) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showHelp]);

  if (!settings.voiceControlEnabled || !isSupported) {
    return null;
  }

  const commands = getCommands();
  const groupedCommands = commands.reduce(
    (acc, cmd) => {
      if (!acc[cmd.category]) acc[cmd.category] = [];
      acc[cmd.category].push(cmd);
      return acc;
    },
    {} as Record<string, typeof commands>
  );

  return (
    <>
      {/* Status indicator */}
      <div
        className="voice-control-active"
        role="status"
        aria-live="polite"
        aria-label={isListening ? 'Voice control listening' : 'Voice control paused'}
      >
        {isListening && <span className="pulse" aria-hidden="true" />}
        <button
          onClick={toggleListening}
          className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          aria-label={isListening ? 'Pause voice control' : 'Resume voice control'}
        >
          {isListening ? (
            <Mic className="w-4 h-4 text-green-500" aria-hidden="true" />
          ) : (
            <MicOff className="w-4 h-4 text-gray-400" aria-hidden="true" />
          )}
          <span className="text-sm">
            {isListening ? 'Listening...' : 'Paused'}
          </span>
        </button>

        <button
          onClick={() => setShowHelp(true)}
          className="p-1 hover:bg-white/10 rounded transition-colors"
          aria-label="Show voice commands help"
        >
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Last command feedback */}
      {lastCommand && (
        <div
          className="fixed bottom-16 right-4 z-[9999] bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300 text-sm px-3 py-2 rounded-lg shadow-md animate-fade-in"
          role="status"
          aria-live="polite"
        >
          Heard: "{lastCommand}"
        </div>
      )}

      {/* Error display */}
      {error && (
        <div
          className="fixed bottom-16 right-4 z-[9999] bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 text-sm px-3 py-2 rounded-lg shadow-md"
          role="alert"
        >
          Voice control error: {error}
        </div>
      )}

      {/* Help modal */}
      {showHelp && (
        <FocusTrap active={showHelp} focusTrapOptions={{ escapeDeactivates: true }}>
        <div
          className="fixed inset-0 z-[10000] bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowHelp(false)}
          role="dialog"
          aria-labelledby="voice-help-title"
          aria-modal="true"
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h2
                id="voice-help-title"
                className="text-lg font-semibold text-gray-900 dark:text-gray-100"
              >
                Voice Commands
              </h2>
              <button
                onClick={() => setShowHelp(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                aria-label="Close help"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto max-h-[60vh]">
              {Object.entries(groupedCommands).map(([category, cmds]) => (
                <div key={category} className="mb-6 last:mb-0">
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                    {category}
                  </h3>
                  <ul className="space-y-2">
                    {cmds.map((cmd, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-3 text-sm"
                      >
                        <span className="flex-shrink-0 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-gray-700 dark:text-gray-300 font-mono text-xs">
                          "{cmd.phrases[0]}"
                        </span>
                        <span className="text-gray-600 dark:text-gray-400">
                          {cmd.description}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="p-4 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                Tip: Speak clearly and wait for the "Listening..." indicator
              </p>
            </div>
          </div>
        </div>
        </FocusTrap>
      )}
    </>
  );
}

export default VoiceControlIndicator;
