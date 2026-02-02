import { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, Sun, Moon, Monitor, Type, Eye, Zap, Brain, 
  Volume2, Timer, TrendingUp, Sparkles, Check
} from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext';

export default function LearningSettingsPage() {
  const { preferences, updatePreferences, loading } = usePreferences();
  const [saving, setSaving] = useState(false);

  const handleUpdate = async (updates: unknown) => {
    setSaving(true);
    await updatePreferences(updates);
    setSaving(false);
  };

  if (loading || !preferences) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
        <div className="max-w-2xl mx-auto motion-safe:animate-pulse">
          <div className="h-8 bg-lsc-cream dark:bg-lsc-brown rounded w-48 mb-6"></div>
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-24 bg-lsc-cream dark:bg-lsc-brown rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <Link
          to="/learn"
          className="inline-flex items-center gap-2 text-lsc-orange dark:text-lsc-orange-light hover:underline mb-6"
        >
          <ArrowLeft aria-hidden="true" className="w-4 h-4" />
          Back to Learning
        </Link>

        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
          Accessibility Settings
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/80 mb-8">
          Customize your learning experience. These settings are designed with neurodivergent learners in mind.
        </p>

        <div className="space-y-6">
          {/* Theme */}
          <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <h2 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Sun aria-hidden="true" className="w-5 h-5" />
              Theme
            </h2>
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: 'light', label: 'Light', icon: Sun },
                { value: 'dark', label: 'Dark', icon: Moon },
                { value: 'system', label: 'System', icon: Monitor },
              ].map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => handleUpdate({ theme: value })}
                  className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-colors ${
                    preferences.theme === value
                      ? 'border-lsc-500 bg-lsc-cream dark:bg-earth-800/20'
                      : 'border-lsc-border dark:border-earth-700 hover:border-lsc-border'
                  }`}
                >
                  <Icon aria-hidden="true" className="w-6 h-6 text-lsc-dark dark:text-lsc-cream" />
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{label}</span>
                  {preferences.theme === value && <Check aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />}
                </button>
              ))}
            </div>
          </section>

          {/* Font Size */}
          <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <h2 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Type aria-hidden="true" className="w-5 h-5" />
              Font Size
            </h2>
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: 'small', label: 'Small', size: '14px' },
                { value: 'medium', label: 'Medium', size: '16px' },
                { value: 'large', label: 'Large', size: '18px' },
              ].map(({ value, label, size }) => (
                <button
                  key={value}
                  onClick={() => handleUpdate({ font_size: value })}
                  className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-colors ${
                    preferences.font_size === value
                      ? 'border-lsc-500 bg-lsc-cream dark:bg-earth-800/20'
                      : 'border-lsc-border dark:border-earth-700 hover:border-lsc-border'
                  }`}
                >
                  <span style={{ fontSize: size }} className="font-medium text-lsc-dark dark:text-lsc-cream">Aa</span>
                  <span className="text-sm text-lsc-dark dark:text-lsc-cream/50">{label}</span>
                  {preferences.font_size === value && <Check aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />}
                </button>
              ))}
            </div>
          </section>

          {/* Accessibility Toggles */}
          <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <h2 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Eye aria-hidden="true" className="w-5 h-5" />
              Visual Accessibility
            </h2>
            <div className="space-y-4">
              {/* Dyslexia Font */}
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <span className="font-medium text-lsc-dark dark:text-lsc-cream">Dyslexia-friendly font</span>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">
                    Uses wider letter spacing and distinct characters
                  </p>
                </div>
                <button
                  onClick={() => handleUpdate({ dyslexia_font: !preferences.dyslexia_font })} aria-pressed={preferences.dyslexia_font} aria-label="Toggle dyslexia-friendly font"
                  className={`relative w-12 h-7 rounded-full transition-colors ${
                    preferences.dyslexia_font ? 'bg-lsc-orange' : 'bg-lsc-border dark:bg-lsc-brown'
                  }`}
                >
                  <span className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    preferences.dyslexia_font ? 'left-6' : 'left-1'
                  }`} />
                </button>
              </label>

              {/* Reduced Motion */}
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <span className="font-medium text-lsc-dark dark:text-lsc-cream">Reduced motion</span>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">
                    Minimizes animations and transitions
                  </p>
                </div>
                <button
                  onClick={() => handleUpdate({ reduced_motion: !preferences.reduced_motion })} aria-pressed={preferences.reduced_motion} aria-label="Toggle reduced motion"
                  className={`relative w-12 h-7 rounded-full transition-colors ${
                    preferences.reduced_motion ? 'bg-lsc-orange' : 'bg-lsc-border dark:bg-lsc-brown'
                  }`}
                >
                  <span className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    preferences.reduced_motion ? 'left-6' : 'left-1'
                  }`} />
                </button>
              </label>

              {/* High Contrast */}
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <span className="font-medium text-lsc-dark dark:text-lsc-cream">High contrast</span>
                  <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">
                    Increases contrast between text and background
                  </p>
                </div>
                <button
                  onClick={() => handleUpdate({ high_contrast: !preferences.high_contrast })} aria-pressed={preferences.high_contrast} aria-label="Toggle high contrast"
                  className={`relative w-12 h-7 rounded-full transition-colors ${
                    preferences.high_contrast ? 'bg-lsc-orange' : 'bg-lsc-border dark:bg-lsc-brown'
                  }`}
                >
                  <span className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                    preferences.high_contrast ? 'left-6' : 'left-1'
                  }`} />
                </button>
              </label>
            </div>
          </section>

          {/* Focus Mode */}
          <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <h2 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Brain aria-hidden="true" className="w-5 h-5" />
              Focus Mode
            </h2>
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-4">
              Choose how content is presented based on your learning style
            </p>
            <div className="space-y-3">
              {[
                { 
                  value: 'balanced', 
                  label: 'Balanced', 
                  desc: 'Standard pacing with all content visible',
                  icon: Sparkles 
                },
                { 
                  value: 'quick_scan', 
                  label: 'Quick Scan', 
                  desc: 'Summaries and key points highlighted first',
                  icon: Zap 
                },
                { 
                  value: 'deep_dive', 
                  label: 'Deep Dive', 
                  desc: 'Full content with minimal distractions',
                  icon: TrendingUp 
                },
              ].map(({ value, label, desc, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => handleUpdate({ focus_mode: value })}
                  className={`w-full flex items-start gap-4 p-4 rounded-2xl border-2 text-left transition-colors ${
                    preferences.focus_mode === value
                      ? 'border-lsc-500 bg-lsc-cream dark:bg-earth-800/20'
                      : 'border-lsc-border dark:border-earth-700 hover:border-lsc-border'
                  }`}
                >
                  <Icon aria-hidden="true" className="w-5 h-5 mt-0.5 text-lsc-dark/60 dark:text-lsc-cream/80" />
                  <div className="flex-1">
                    <span className="font-medium text-lsc-dark dark:text-lsc-cream">{label}</span>
                    <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">{desc}</p>
                  </div>
                  {preferences.focus_mode === value && (
                    <Check aria-hidden="true" className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* Pressure-Free Learning */}
          <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <h2 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Timer aria-hidden="true" className="w-5 h-5" />
              Pressure-Free Learning
            </h2>
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <span className="font-medium text-lsc-dark dark:text-lsc-cream">Hide streak counters</span>
                <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80">
                  Removes daily streak and progress pressure indicators
                </p>
              </div>
              <button
                onClick={() => handleUpdate({ hide_streaks: !preferences.hide_streaks })} aria-pressed={preferences.hide_streaks} aria-label="Toggle hide streak counters"
                className={`relative w-12 h-7 rounded-full transition-colors ${
                  preferences.hide_streaks ? 'bg-lsc-orange' : 'bg-lsc-border dark:bg-lsc-brown'
                }`}
              >
                <span className={`absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                  preferences.hide_streaks ? 'left-6' : 'left-1'
                }`} />
              </button>
            </label>
          </section>

          {/* Content Format Preference */}
          <section className="bg-lsc-white dark:bg-earth-800 rounded-xl p-6 shadow-sm">
            <h2 className="font-medium text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Volume2 className="w-5 h-5" />
              Preferred Content Format
            </h2>
            <p className="text-sm text-lsc-dark/60 dark:text-lsc-cream/80 mb-4">
              When multiple formats are available, automatically show your preferred version
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'default', label: 'Default' },
                { value: 'audio', label: 'Audio' },
                { value: 'visual', label: 'Visual' },
                { value: 'text_only', label: 'Text Only' },
              ].map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => handleUpdate({ preferred_content_variant: value })}
                  className={`flex items-center justify-center gap-2 p-3 rounded-2xl border-2 transition-colors ${
                    preferences.preferred_content_variant === value
                      ? 'border-lsc-500 bg-lsc-cream dark:bg-earth-800/20'
                      : 'border-lsc-border dark:border-earth-700 hover:border-lsc-border'
                  }`}
                >
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">{label}</span>
                  {preferences.preferred_content_variant === value && (
                    <Check aria-hidden="true" className="w-4 h-4 text-lsc-orange dark:text-lsc-orange-light" />
                  )}
                </button>
              ))}
            </div>
          </section>
        </div>

        {saving && (
          <div className="fixed bottom-4 right-4 bg-lsc-orange text-white px-4 py-2 rounded-2xl shadow-lg">
            Saving...
          </div>
        )}
      </div>
    </div>
  );
}
