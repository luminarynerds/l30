/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable react-refresh/only-export-components */
import * as Sentry from "@/lib/sentry-lazy"
/**
 * Settings Export/Import
 *
 * Allows users to export their accessibility settings to a file
 * and import settings from a file or shared link.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, Upload, Check, AlertCircle, Share2, QrCode, X } from 'lucide-react';
import { useUnifiedAccessibility } from '../hooks/useUnifiedAccessibility';
import type { AccessibilitySettings } from '../types/accessibility.types';
import { DEFAULT_SETTINGS } from '../config/defaults.config';
import { COPY_FEEDBACK_DURATION_MS, SUCCESS_FEEDBACK_DURATION_MS, TOAST_DURATION_MS } from '@/constants/timeouts';
import { t } from '@/i18n'

interface SettingsExportImportProps {
  /** Callback when settings are imported */
  onImport?: (settings: Partial<AccessibilitySettings>) => void;
  /** Callback when settings are exported */
  onExport?: () => void;
  /** Show as compact buttons or full panel */
  variant?: 'buttons' | 'panel';
  /** Additional CSS classes */
  className?: string;
}

/**
 * Validate imported settings against schema
 */
function validateSettings(data: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Invalid settings format'] };
  }

  const settings = data as Record<string, unknown>;

  // Check for required structure
  if (!('version' in settings)) {
    errors.push('Missing version field');
  }

  if (!('settings' in settings) || typeof settings.settings !== 'object') {
    errors.push('Missing or invalid settings object');
  }

  // Validate known setting types
  const settingsObj = settings.settings as Record<string, unknown>;

  if (settingsObj) {
    // Validate boolean fields
    const booleanFields = [
      'dyslexiaFont', 'reduceMotion', 'highContrast', 'focusMode',
      'quietMode', 'bionicReading', 'blinders', 'breakReminders',
    ];

    for (const field of booleanFields) {
      if (field in settingsObj && typeof settingsObj[field] !== 'boolean') {
        errors.push(`Invalid type for ${field}: expected boolean`);
      }
    }

    // Validate enum fields
    const validFontSizes = ['normal', 'large', 'xlarge'];
    if (settingsObj.fontSize && !validFontSizes.includes(settingsObj.fontSize as string)) {
      errors.push(`Invalid fontSize: ${settingsObj.fontSize}`);
    }

    const validThemes = ['light', 'dark', 'high-contrast', 'system'];
    if (settingsObj.theme && !validThemes.includes(settingsObj.theme as string)) {
      errors.push(`Invalid theme: ${settingsObj.theme}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Generate a shareable URL with settings encoded
 */
function generateShareableUrl(settings: Partial<AccessibilitySettings>): string {
  const encoded = btoa(JSON.stringify(settings));
  const url = new URL(window.location.href);
  url.searchParams.set('a11y', encoded);
  return url.toString();
}

/**
 * Parse settings from URL parameter
 */
function parseSettingsFromUrl(): Partial<AccessibilitySettings> | null {
  try {
    const url = new URL(window.location.href);
    const encoded = url.searchParams.get('a11y');
    if (!encoded) return null;

    const decoded = JSON.parse(atob(encoded));
    const validation = validateSettings({ version: 1, settings: decoded });

    if (!validation.valid) {
      Sentry.captureMessage('Invalid settings in URL: ' + JSON.stringify(validation.errors), 'warning');
      return null;
    }

    return decoded;
  } catch (_error: unknown) {
    Sentry.captureMessage('Failed to parse settings from URL:', 'warning');
    return null;
  }
}

export function SettingsExportImport({
  onImport,
  onExport,
  variant = 'panel',
  className = '',
}: SettingsExportImportProps) {
  const { settings, updateSetting } = useUnifiedAccessibility();
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  /**
   * Export settings to JSON file
   */
  const handleExport = useCallback(() => {
    const exportData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: settings,
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `accessibility-settings-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onExport?.();
  }, [settings, onExport]);

  /**
   * Import settings from file
   */
  const handleFileImport = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      setImportError(null);
      setImportSuccess(false);

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string);
          const validation = validateSettings(data);

          if (!validation.valid) {
            setImportError(validation.errors.join(', '));
            return;
          }

          // Apply imported settings
          const importedSettings = data.settings as Partial<AccessibilitySettings>;
          Object.entries(importedSettings).forEach(([key, value]) => {
            if (key in DEFAULT_SETTINGS) {
              updateSetting(key as keyof AccessibilitySettings, value as never);
            }
          });

          setImportSuccess(true);
          onImport?.(importedSettings);

          // Clear success message after feedback duration
          setTimeout(() => setImportSuccess(false), SUCCESS_FEEDBACK_DURATION_MS);
        } catch (_error: unknown) {
          setImportError('Failed to parse settings file');
        }
      };

      reader.onerror = () => {
        setImportError('Failed to read file');
      };

      reader.readAsText(file);

      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [updateSetting, onImport]
  );

  /**
   * Copy shareable link to clipboard
   */
  const handleCopyLink = useCallback(async () => {
    const url = generateShareableUrl(settings);

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS);
    } catch (_error: unknown) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = url;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS);
    }
  }, [settings]);

  if (variant === 'buttons') {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-3 py-2 text-sm bg-earth-100 dark:bg-earth-800 hover:bg-earth-200 dark:hover:bg-earth-700 rounded-lg transition-colors"
          aria-label={t('aria.accessibility.exportAccessibilitySettings')}
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export
        </button>

        <label className="flex items-center gap-2 px-3 py-2 text-sm bg-earth-100 dark:bg-earth-800 hover:bg-earth-200 dark:hover:bg-earth-700 rounded-lg transition-colors cursor-pointer">
          <Upload className="w-4 h-4" aria-hidden="true" />
          Import
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileImport}
            className="sr-only"
            aria-label={t('aria.accessibility.importAccessibilitySettingsFile')}
          />
        </label>

        <button
          onClick={() => setShowQr(true)}
          className="flex items-center gap-2 px-3 py-2 text-sm bg-earth-100 dark:bg-earth-800 hover:bg-earth-200 dark:hover:bg-earth-700 rounded-lg transition-colors"
          aria-label="Show QR code for settings transfer"
        >
          <QrCode className="w-4 h-4" aria-hidden="true" />
          QR Code
        </button>

        {showQr && (
          <QrModal
            url={generateShareableUrl(settings)}
            onClose={() => setShowQr(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className={`p-4 bg-earth-50 dark:bg-earth-800 rounded-xl ${className}`}>
      <h3 className="text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-3">
        Export & Import Settings
      </h3>

      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mb-4">
        Save your accessibility preferences to a file or share them via link.
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {/* Export button */}
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-300 hover:bg-status-warning-200 dark:hover:bg-status-warning-900/50 rounded-lg transition-colors text-sm font-medium"
          aria-label={t('aria.accessibility.exportAccessibilitySettingsToFile')}
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export to File
        </button>

        {/* Import button */}
        <label className="flex items-center gap-2 px-4 py-2 bg-earth-100 dark:bg-earth-800/30 text-lsc-rose dark:text-lsc-rose-light hover:bg-earth-200 dark:hover:bg-earth-800/50 rounded-lg transition-colors text-sm font-medium cursor-pointer">
          <Upload className="w-4 h-4" aria-hidden="true" />
          Import from File
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileImport}
            className="sr-only"
            aria-label={t('aria.accessibility.selectAccessibilitySettingsFileTo')}
          />
        </label>

        {/* Share link button */}
        <button
          onClick={handleCopyLink}
          className="flex items-center gap-2 px-4 py-2 bg-status-success-100 dark:bg-status-success-900/30 text-status-success-700 dark:text-status-success-300 hover:bg-status-success-200 dark:hover:bg-status-success-900/50 rounded-lg transition-colors text-sm font-medium"
          aria-label={copied ? 'Link copied!' : 'Copy shareable link'}
        >
          {copied ? (
            <>
              <Check className="w-4 h-4" aria-hidden="true" />
              Copied!
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4" aria-hidden="true" />
              Copy Share Link
            </>
          )}
        </button>

        {/* QR code button */}
        <button
          onClick={() => setShowQr(true)}
          className="flex items-center gap-2 px-4 py-2 bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-700 dark:text-status-warning-300 hover:bg-status-warning-200 dark:hover:bg-status-warning-900/50 rounded-lg transition-colors text-sm font-medium"
          aria-label="Show QR code for settings transfer"
        >
          <QrCode className="w-4 h-4" aria-hidden="true" />
          Show QR Code
        </button>
      </div>

      {/* QR code modal */}
      {showQr && (
        <QrModal
          url={generateShareableUrl(settings)}
          onClose={() => setShowQr(false)}
        />
      )}

      {/* Status messages */}
      {importError && (
        <div
          className="flex items-center gap-2 p-3 bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-lg text-status-danger-700 dark:text-status-danger-300 text-sm"
          role="alert"
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          {importError}
        </div>
      )}

      {importSuccess && (
        <div
          className="flex items-center gap-2 p-3 bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg text-status-success-700 dark:text-status-success-300 text-sm"
          role="status"
        >
          <Check className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          Settings imported successfully!
        </div>
      )}
    </div>
  );
}

/**
 * QR code modal overlay
 */
function QrModal({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="QR code for accessibility settings"
    >
      <div className="relative bg-lsc-white dark:bg-earth-900 rounded-2xl p-8 shadow-xl max-w-sm w-full mx-4">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1 text-lsc-dark/60 dark:text-lsc-cream/60 hover:text-lsc-dark dark:hover:text-lsc-cream rounded-lg transition-colors"
          aria-label="Close QR code"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center gap-4">
          <QRCodeSVG
            value={url}
            size={220}
            level="M"
            className="rounded-lg"
          />
          <p className="text-sm text-center text-lsc-dark/70 dark:text-lsc-cream/70">
            Scan with your phone to apply these settings
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Hook to auto-import accessibility settings from URL on page load.
 * Parses the ?a11y= parameter, applies settings, shows feedback,
 * and cleans up the URL.
 */
export function useUrlSettingsImport() {
  const { updateSetting } = useUnifiedAccessibility();
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    const parsed = parseSettingsFromUrl();
    if (!parsed) return;

    Object.entries(parsed).forEach(([key, value]) => {
      if (key in DEFAULT_SETTINGS) {
        updateSetting(key as keyof AccessibilitySettings, value as never);
      }
    });

    setBanner('Accessibility settings applied from shared link');

    // Clean the URL
    const url = new URL(window.location.href);
    url.searchParams.delete('a11y');
    window.history.replaceState({}, document.title, url.toString());

    const timer = setTimeout(() => setBanner(null), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return banner;
}

// Export utility functions
export { validateSettings, generateShareableUrl, parseSettingsFromUrl };
export default SettingsExportImport;
