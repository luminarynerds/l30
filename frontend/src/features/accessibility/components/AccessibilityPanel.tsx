import { useState, useEffect, useCallback } from "react";
import { Sparkles, ChevronDown, ChevronRight, RotateCcw, Keyboard } from "lucide-react";
import { useFocusTrap } from "../../../hooks/useFocusTrap";
import PanelHeader from "./PanelHeader";
import LanguageSection from "./sections/LanguageSection";
import FontSection from "./sections/FontSection";
import SpacingSection from "./sections/SpacingSection";
import ThemeSection from "./sections/ThemeSection";
import ColorBlindSection from "./sections/ColorBlindSection";
import AdditionalToggles from "./sections/AdditionalToggles";
import NeuroInclusiveControls from "../../../components/NeuroInclusiveControls";
import type {
  Language,
  FontSize,
  LineSpacing,
  Theme,
  ColorBlindMode
} from "../index";

interface AccessibilityPanelProps {
  // Current settings
  language: Language;
  dyslexiaFont: boolean;
  fontSize: FontSize;
  lineSpacing: LineSpacing;
  theme: Theme;
  colorBlindMode: ColorBlindMode;
  highContrast: boolean;
  reduceMotion: boolean;
  readingGuide: boolean;
  focusMode: boolean;

  // Update callbacks
  onLanguageChange: (language: Language) => void;
  onDyslexiaFontChange: (enabled: boolean) => void;
  onFontSizeChange: (size: FontSize) => void;
  onLineSpacingChange: (spacing: LineSpacing) => void;
  onThemeChange: (theme: Theme) => void;
  onColorBlindModeChange: (mode: ColorBlindMode) => void;
  onHighContrastChange: (enabled: boolean) => void;
  onReduceMotionChange: (enabled: boolean) => void;
  onReadingGuideChange: (enabled: boolean) => void;
  onFocusModeChange: (enabled: boolean) => void;
  onReset: () => void;
  onClose: () => void;

  // Other callbacks
  onQuickSetup: () => void;

  // Translations
  labels: {
    title: string;
    close: string;
    language: string;
    dyslexiaFont: string;
    dyslexiaFontDesc: string;
    fontSize: string;
    fontSizeNormal: string;
    fontSizeLarge: string;
    fontSizeXLarge: string;
    lineSpacing: string;
    lineSpacingNormal: string;
    lineSpacingRelaxed: string;
    lineSpacingLoose: string;
    theme: string;
    themeLight: string;
    themeDark: string;
    colorBlindMode: string;
    colorBlindNone: string;
    colorBlindNoneDesc: string;
    colorBlindDeuteranopia: string;
    colorBlindDeuteranopiaDesc: string;
    colorBlindProtanopia: string;
    colorBlindProtanopiaDesc: string;
    colorBlindTritanopia: string;
    colorBlindTritanopiaDesc: string;
    colorBlindAchromatopsia: string;
    colorBlindAchromatopsiaDesc: string;
    neuroInclusive: string;
    neuroInclusiveDesc: string;
    highContrast: string;
    reduceMotion: string;
    readingGuide: string;
    focusMode: string;
    quickSetup: string;
    reset: string;
  };
}

/**
 * Main accessibility settings panel
 * Orchestrates all accessibility sections
 * Implements WCAG 2.2 dialog pattern with:
 * - Focus trap to keep focus within panel
 * - Escape key to close
 * - aria-modal for screen readers
 */
export default function AccessibilityPanel(props: AccessibilityPanelProps) {
  const [showNeuroControls, setShowNeuroControls] = useState(false);
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);

  // Focus trap for modal dialog
  const panelRef = useFocusTrap<HTMLDivElement>({
    isActive: true,
    initialFocus: true,
    restoreFocus: true
  });

  // Handle Escape key to close panel
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      props.onClose();
    }
  }, [props]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div
      ref={panelRef}
      className="fixed inset-x-4 sm:inset-x-auto sm:right-4 sm:left-auto bottom-20 sm:bottom-16 bg-white dark:bg-dark-bg dark:bg-dark-bg-secondary rounded-xl shadow-lg w-auto sm:w-80 max-h-[70vh] sm:max-h-[600px] overflow-y-auto border dark:border-dark-border z-50"
      role="dialog"
      aria-modal="true"
      aria-label={props.labels.title}
    >
      <PanelHeader
        title={props.labels.title}
        onClose={props.onClose}
        closeLabel={props.labels.close}
      />

      <div className="p-4 space-y-6">
        {/* Language Selection */}
        <LanguageSection
          currentLanguage={props.language as import("../../../i18n/translations").Language}
          onLanguageChange={props.onLanguageChange}
          label={props.labels.language}
        />

        {/* Font Settings */}
        <FontSection
          dyslexiaFont={props.dyslexiaFont}
          fontSize={props.fontSize}
          onDyslexiaFontChange={props.onDyslexiaFontChange}
          onFontSizeChange={props.onFontSizeChange}
          labels={{
            dyslexiaFont: props.labels.dyslexiaFont,
            dyslexiaFontDesc: props.labels.dyslexiaFontDesc,
            fontSize: props.labels.fontSize,
            normal: props.labels.fontSizeNormal,
            large: props.labels.fontSizeLarge,
            xlarge: props.labels.fontSizeXLarge
          }}
        />

        {/* Line Spacing */}
        <SpacingSection
          lineSpacing={props.lineSpacing}
          onLineSpacingChange={props.onLineSpacingChange}
          labels={{
            lineSpacing: props.labels.lineSpacing,
            normal: props.labels.lineSpacingNormal,
            relaxed: props.labels.lineSpacingRelaxed,
            loose: props.labels.lineSpacingLoose
          }}
        />

        {/* Theme */}
        <ThemeSection
          theme={props.theme}
          onThemeChange={props.onThemeChange}
          labels={{
            theme: props.labels.theme,
            light: props.labels.themeLight,
            dark: props.labels.themeDark
          }}
        />

        {/* Color Blind Mode */}
        <ColorBlindSection
          colorBlindMode={props.colorBlindMode}
          onColorBlindModeChange={props.onColorBlindModeChange}
          labels={{
            colorBlindMode: props.labels.colorBlindMode,
            none: props.labels.colorBlindNone,
            noneDesc: props.labels.colorBlindNoneDesc,
            deuteranopia: props.labels.colorBlindDeuteranopia,
            deuteranopiaDesc: props.labels.colorBlindDeuteranopiaDesc,
            protanopia: props.labels.colorBlindProtanopia,
            protanopiaDesc: props.labels.colorBlindProtanopiaDesc,
            tritanopia: props.labels.colorBlindTritanopia,
            tritanopiaDesc: props.labels.colorBlindTritanopiaDesc,
            achromatopsia: props.labels.colorBlindAchromatopsia,
            achromatopsiaDesc: props.labels.colorBlindAchromatopsiaDesc
          }}
        />

        {/* Keyboard Shortcuts Panel */}
        <div className="border-t dark:border-dark-border pt-4">
          <button
            type="button"
            onClick={() => setShowKeyboardShortcuts(!showKeyboardShortcuts)}
            aria-expanded={showKeyboardShortcuts}
            aria-controls="keyboard-shortcuts-panel"
            className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-lg border-2 border-earth-300 dark:border-earth-600 hover:border-earth-400 dark:hover:border-lsc-orange transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-lsc-orange/50"
          >
            <div className="flex items-center gap-3">
              <Keyboard className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
              <div className="text-left">
                <div className="font-bold text-earth-900 dark:text-dark-text dark:text-earth-100">
                  Keyboard Shortcuts
                </div>
                <div className="text-xs text-earth-600 dark:text-earth-800 dark:text-earth-200">
                  View all available shortcuts
                </div>
              </div>
            </div>
            {showKeyboardShortcuts ? (
              <ChevronDown className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
            )}
          </button>

          {showKeyboardShortcuts && (
            <div id="keyboard-shortcuts-panel" className="mt-4 space-y-3 p-4 bg-white dark:bg-dark-bg-secondary rounded-lg">
              <div className="space-y-2">
                <h4 className="font-semibold text-sm text-earth-900 dark:text-earth-100">Accessibility Features</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-earth-700 dark:text-earth-300">Toggle Reading Ruler</span>
                    <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs font-mono border border-earth-300 dark:border-earth-500">R</kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-earth-700 dark:text-earth-300">Toggle Focus Mode</span>
                    <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs font-mono border border-earth-300 dark:border-earth-500">F</kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-earth-700 dark:text-earth-300">Open Accessibility Panel</span>
                    <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs font-mono border border-earth-300 dark:border-earth-500">A</kbd>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-sm text-earth-900 dark:text-earth-100">Navigation</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-earth-700 dark:text-earth-300">Skip to Main Content</span>
                    <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs font-mono border border-earth-300 dark:border-earth-500">Tab</kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-earth-700 dark:text-earth-300">Search Catalog</span>
                    <div className="flex gap-1">
                      <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs font-mono border border-earth-300 dark:border-earth-500">Ctrl</kbd>
                      <span className="text-earth-600 dark:text-earth-300">+</span>
                      <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs font-mono border border-earth-300 dark:border-earth-500">K</kbd>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-earth-700 dark:text-earth-300">Go to Home Page</span>
                    <div className="flex gap-1">
                      <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs font-mono border border-earth-300 dark:border-earth-500">Ctrl</kbd>
                      <span className="text-earth-600 dark:text-earth-300">+</span>
                      <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs font-mono border border-earth-300 dark:border-earth-500">H</kbd>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-sm text-earth-900 dark:text-earth-100">General</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-earth-700 dark:text-earth-300">Close Dialog/Modal</span>
                    <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs font-mono border border-earth-300 dark:border-earth-500">Esc</kbd>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-earth-700 dark:text-earth-300">Activate Button/Link</span>
                    <div className="flex gap-1">
                      <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs font-mono border border-earth-300 dark:border-earth-500">Enter</kbd>
                      <span className="text-earth-600 dark:text-earth-300">or</span>
                      <kbd className="px-2 py-1 bg-earth-100 dark:bg-earth-800 rounded text-xs font-mono border border-earth-300 dark:border-earth-500">Space</kbd>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-xs text-earth-600 dark:text-earth-300 pt-2 border-t border-earth-200 dark:border-earth-700">
                Note: Keyboard shortcuts help you navigate faster and reduce mouse usage, which can be helpful for users with motor difficulties or those who prefer keyboard navigation.
              </p>
            </div>
          )}
        </div>

        {/* Neuro-Inclusive Settings Section */}
        <div className="border-t dark:border-dark-border pt-4">
          <button
            type="button"
            onClick={() => setShowNeuroControls(!showNeuroControls)}
            aria-expanded={showNeuroControls}
            aria-controls="neuro-inclusive-controls"
            className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg border-2 border-purple-300 dark:border-purple-700 hover:border-purple-400 dark:hover:border-purple-600 transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-purple-500/50"
          >
            <div className="flex items-center gap-3">
              <Sparkles className="w-6 h-6 text-purple-600 dark:text-purple-400" aria-hidden="true" />
              <div className="text-left">
                <div className="font-bold text-earth-900 dark:text-dark-text dark:text-earth-100">
                  {props.labels.neuroInclusive}
                </div>
                <div className="text-xs text-earth-600 dark:text-earth-800 dark:text-earth-200">
                  {props.labels.neuroInclusiveDesc}
                </div>
              </div>
            </div>
            {showNeuroControls ? (
              <ChevronDown className="w-5 h-5 text-purple-600 dark:text-purple-400" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-5 h-5 text-purple-600 dark:text-purple-400" aria-hidden="true" />
            )}
          </button>

          {showNeuroControls && (
            <div id="neuro-inclusive-controls" className="mt-4">
              <NeuroInclusiveControls />
            </div>
          )}
        </div>

        {/* Additional Options */}
        <AdditionalToggles
          highContrast={props.highContrast}
          reduceMotion={props.reduceMotion}
          readingGuide={props.readingGuide}
          focusMode={props.focusMode}
          dyslexiaFont={props.dyslexiaFont}
          onHighContrastChange={props.onHighContrastChange}
          onReduceMotionChange={props.onReduceMotionChange}
          onReadingGuideChange={props.onReadingGuideChange}
          onFocusModeChange={props.onFocusModeChange}
          onDyslexiaFontChange={props.onDyslexiaFontChange}
          labels={{
            highContrast: props.labels.highContrast,
            reduceMotion: props.labels.reduceMotion,
            readingGuide: props.labels.readingGuide,
            focusMode: props.labels.focusMode,
            dyslexiaFont: props.labels.dyslexiaFont,
            dyslexiaFontDesc: props.labels.dyslexiaFontDesc
          }}
        />

        {/* Quick Setup & Reset Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={props.onQuickSetup}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-purple-500/50"
            title={props.labels.quickSetup}
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span className="text-sm">{props.labels.quickSetup}</span>
          </button>
          <button
            type="button"
            onClick={props.onReset}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-earth-100 dark:bg-dark-bg-tertiary hover:bg-earth-200 dark:hover:bg-dark-border text-earth-700 dark:text-earth-300 font-medium rounded-lg transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-earth-500/50"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span className="text-sm">{props.labels.reset}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
