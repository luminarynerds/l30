/**
 * Preferences Merge Dialog
 * Shows when logging in with existing anonymous preferences
 */

import { useState } from "react";
import { Modal } from '../../../components/ui/Modal';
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

  const footerContent = (
    <div className="w-full space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={handleKeepLocal}
          disabled={isSaving}
          className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700
                   disabled:opacity-50 disabled:cursor-not-allowed transition-colors
                   focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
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

      <p className="text-xs text-gray-700 dark:text-gray-800 dark:text-gray-200 text-center">
        Your settings will be saved to your account and synced across all devices.
      </p>
    </div>
  );

  return (
    <Modal
      isOpen={true}
      onClose={onComplete}
      title="Sync Your Accessibility Settings"
      size="2xl"
      dismissible={!isSaving}
      footer={footerContent}
    >
      <p
        className="text-gray-700 dark:text-gray-600 mb-6"
      >
        You have accessibility settings saved locally on this device and also
        saved to your account. Which settings would you like to use?
      </p>

      <div className="space-y-4">
        <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 dark:text-dark-text dark:text-white mb-2">
            This Device (Local Settings)
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-800 dark:text-gray-200">
            Settings saved on this device while browsing without logging in.
          </p>
        </div>

        <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 dark:text-dark-text dark:text-white mb-2">
            Your Account Settings
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-800 dark:text-gray-200">
            Settings synced across all your devices.
          </p>
        </div>
      </div>
    </Modal>
  );
}
