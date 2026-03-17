/**
 * Preferences Merge Dialog
 * Shows when logging in with existing anonymous preferences
 */

import { useState, useEffect } from "react";
import FocusTrap from 'focus-trap-react';
import type { AccessibilitySettings } from '../types/accessibility.types';
import { saveMergedSettings } from '../hooks/useAccessibilitySync';

interface PreferencesMergeDialogProps {
  localSettings: AccessibilitySettings;
  apiSettings: AccessibilitySettings;
  onComplete: () => void;
}

/**
 * Dialog to merge local and API preferences on login
 */
export function PreferencesMergeDialog({
  localSettings,
  apiSettings,
  onComplete,
}: PreferencesMergeDialogProps) {
  const [isSaving, setIsSaving] = useState(false);

  // Handle Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        e.preventDefault();
        onComplete();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSaving, onComplete]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const handleKeepLocal = async () => {
    setIsSaving(true);
    await saveMergedSettings(localSettings);
    setIsSaving(false);
    onComplete();
  };

  const handleKeepAPI = async () => {
    setIsSaving(true);
    // Save API settings to localStorage
    localStorage.setItem('accessibility-settings', JSON.stringify(apiSettings));
    setIsSaving(false);
    onComplete();
  };

  const handleMerge = async () => {
    setIsSaving(true);
    // Merge: API takes precedence for conflicts
    const merged = { ...localSettings, ...apiSettings };
    await saveMergedSettings(merged);
    setIsSaving(false);
    onComplete();
  };

  return (
    <FocusTrap active={true} focusTrapOptions={{ escapeDeactivates: true }}>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="merge-dialog-title"
      aria-describedby="merge-dialog-description"
    >
      <div className="bg-white dark:bg-dark-bg dark:bg-earth-800 rounded-lg shadow-lg max-w-2xl w-full mx-4 p-6">
        <h2
          id="merge-dialog-title"
          className="text-2xl font-semibold text-earth-900 dark:text-dark-text dark:text-white mb-4"
        >
          Sync Your Accessibility Settings
        </h2>

        <p
          id="merge-dialog-description"
          className="text-earth-700 dark:text-earth-300 mb-6"
        >
          You have accessibility settings saved locally on this device and also
          saved to your account. Which settings would you like to use?
        </p>

        <div className="space-y-4 mb-6">
          <div className="border border-earth-300 dark:border-earth-500 rounded-lg p-4">
            <h3 className="font-semibold text-earth-900 dark:text-dark-text dark:text-white mb-2">
              This Device (Local Settings)
            </h3>
            <p className="text-sm text-earth-600 dark:text-earth-800 dark:text-earth-200">
              Settings saved on this device while browsing without logging in.
            </p>
          </div>

          <div className="border border-earth-300 dark:border-earth-500 rounded-lg p-4">
            <h3 className="font-semibold text-earth-900 dark:text-dark-text dark:text-white mb-2">
              Your Account Settings
            </h3>
            <p className="text-sm text-earth-600 dark:text-earth-800 dark:text-earth-200">
              Settings synced across all your devices.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleKeepLocal}
            disabled={isSaving}
            className="flex-1 px-4 py-3 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90
                     disabled:opacity-50 disabled:cursor-not-allowed transition-colors
                     focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2"
            aria-label="Keep settings from this device"
          >
            Keep This Device Settings
          </button>

          <button
            onClick={handleKeepAPI}
            disabled={isSaving}
            className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700
                     disabled:opacity-50 disabled:cursor-not-allowed transition-colors
                     focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
            aria-label="Keep account settings"
          >
            Keep Account Settings
          </button>

          <button
            onClick={handleMerge}
            disabled={isSaving}
            className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700
                     disabled:opacity-50 disabled:cursor-not-allowed transition-colors
                     focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
            aria-label="Merge both settings together"
          >
            Merge Both
          </button>
        </div>

        <p className="text-xs text-earth-700 dark:text-earth-800 dark:text-earth-200 mt-4 text-center">
          Your settings will be saved to your account and synced across all devices.
        </p>
      </div>
    </div>
    </FocusTrap>
  );
}
