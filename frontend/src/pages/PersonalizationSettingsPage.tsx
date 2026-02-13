import { useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext';
import { useDashboardLayout } from '../hooks/useDashboardLayout';
import { useFavoriteActions } from '../hooks/useFavoriteActions';

export default function PersonalizationSettingsPage() {
  const [activeTab, setActiveTab] = useState('display');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const tabs = [
    { id: 'display', label: 'Display & Theme' },
    { id: 'dashboard', label: 'Dashboard Layout' },
    { id: 'actions', label: 'Favorite Actions' },
    { id: 'keyboard', label: 'Keyboard Shortcuts' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'productivity', label: 'Productivity' },
    { id: 'workflow', label: 'Workflow' },
  ];

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-earth-900 dark:text-white mb-8">
          Personalization Settings
        </h1>

        {saved && (
          <div className="mb-6 p-4 bg-green-50 dark:bg-green-900 border border-green-200 dark:border-green-700 rounded-lg">
            <p className="text-green-800 dark:text-green-100">Settings saved successfully!</p>
          </div>
        )}

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-3">
            <nav className="space-y-2 bg-white dark:bg-earth-800 rounded-lg p-4 sticky top-4">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-100 dark:bg-blue-900 text-blue-900 dark:text-blue-100'
                      : 'text-earth-600 dark:text-earth-300 hover:bg-earth-100 dark:hover:bg-earth-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="col-span-9">
            <div className="bg-white dark:bg-earth-800 rounded-lg p-8 space-y-6">
              {activeTab === 'display' && <DisplaySettings onSave={handleSave} />}
              {activeTab === 'dashboard' && <DashboardLayoutSettings onSave={handleSave} />}
              {activeTab === 'actions' && <FavoriteActionsSettings onSave={handleSave} />}
              {activeTab === 'keyboard' && <KeyboardShortcutsSettings onSave={handleSave} />}
              {activeTab === 'notifications' && <NotificationSettings onSave={handleSave} />}
              {activeTab === 'productivity' && <ProductivitySettings onSave={handleSave} />}
              {activeTab === 'workflow' && <WorkflowSettings onSave={handleSave} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DisplaySettings({ onSave }: { onSave: () => void }) {
  const { preferences, updatePreferences } = usePreferences();

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-earth-900 dark:text-white">Display & Theme</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
            Theme
          </label>
          <select
            value={preferences.theme}
            onChange={async (e) => {
              await updatePreferences({ theme: e.target.value as any });
              onSave();
            }}
            className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-white"
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">Font Size</label>
          <div className="flex gap-3">
            {['small', 'medium', 'large'].map(size => (
              <button
                key={size}
                onClick={async () => {
                  await updatePreferences({ font_size: size as any });
                  onSave();
                }}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  preferences.font_size === size
                    ? 'bg-blue-600 text-white'
                    : 'bg-earth-200 dark:bg-earth-700 text-earth-800 dark:text-earth-200'
                }`}
              >
                {size.charAt(0).toUpperCase() + size.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-4 border-t border-earth-200 dark:border-earth-700">
          <h3 className="text-lg font-semibold text-earth-900 dark:text-white mb-4">Accessibility</h3>
          {(['dyslexia_font', 'reduced_motion', 'high_contrast', 'compact_mode'] as const).map(option => {
            const labels: Record<typeof option, string> = {
              dyslexia_font: 'Dyslexia-friendly font',
              reduced_motion: 'Reduce motion',
              high_contrast: 'High contrast mode',
              compact_mode: 'Compact mode',
            };
            return (
              <label key={option} className="flex items-center gap-3 mb-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences[option]}
                  onChange={async (e) => {
                    await updatePreferences({ [option]: e.target.checked });
                    onSave();
                  }}
                  className="w-5 h-5 rounded"
                />
                <span className="text-earth-700 dark:text-earth-300">{labels[option]}</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function DashboardLayoutSettings({ onSave: _onSave }: { onSave: () => void }) {
  const { layout } = useDashboardLayout();
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-earth-900 dark:text-white">Dashboard Layout</h2>
      <div className="bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-700 rounded-lg p-4">
        <p className="text-blue-800 dark:text-blue-100 text-sm">
          Configure your dashboard widgets from your dashboard directly.
        </p>
      </div>
      {layout.length === 0 ? (
        <p className="text-earth-500 dark:text-earth-400">No widgets configured yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {layout.map((widget: any) => (
            <div key={widget.id} className="border border-earth-300 dark:border-earth-600 rounded-lg p-4">
              <h4 className="font-medium text-earth-900 dark:text-white">{widget.type}</h4>
              <p className="text-sm text-earth-500 dark:text-earth-400">ID: {widget.id}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FavoriteActionsSettings({ onSave }: { onSave: () => void }) {
  const { favorites, removeFavorite } = useFavoriteActions();
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-earth-900 dark:text-white">Favorite Actions</h2>
      <div className="bg-blue-50 dark:bg-blue-900 border border-blue-200 dark:border-blue-700 rounded-lg p-4">
        <p className="text-blue-800 dark:text-blue-100 text-sm">
          Pin your most-used actions for quick access throughout the app.
        </p>
      </div>
      {favorites.length === 0 ? (
        <p className="text-earth-500 dark:text-earth-400">No favorite actions yet.</p>
      ) : (
        <ul className="space-y-2">
          {(favorites as any[]).map((fav, idx) => (
            <li key={idx} className="flex items-center justify-between bg-earth-100 dark:bg-earth-700 p-3 rounded-lg">
              <span className="text-earth-900 dark:text-white">
                {typeof fav === 'string' ? fav : fav.label}
              </span>
              <button
                onClick={() => {
                  const actionId = typeof fav === 'string' ? fav : fav.id;
                  removeFavorite(actionId);
                  onSave();
                }}
                className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function KeyboardShortcutsSettings({ onSave }: { onSave: () => void }) {
  const { preferences, updatePreferences } = usePreferences();
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-earth-900 dark:text-white">Keyboard Shortcuts</h2>
      <div>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={preferences.keyboard_shortcuts_enabled}
            onChange={async (e) => {
              await updatePreferences({ keyboard_shortcuts_enabled: e.target.checked });
              onSave();
            }}
            className="w-5 h-5 rounded"
          />
          <span className="text-earth-700 dark:text-earth-300">Enable keyboard shortcuts</span>
        </label>
      </div>
      {preferences.keyboard_shortcuts_enabled && (
        <div className="bg-earth-100 dark:bg-earth-700 rounded-lg p-4">
          <h3 className="font-semibold text-earth-900 dark:text-white mb-4">Common Shortcuts</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <code className="px-2 py-1 bg-earth-200 dark:bg-earth-600 rounded text-earth-900 dark:text-white">Ctrl+K</code>
              <p className="text-earth-600 dark:text-earth-400 mt-1">Quick search</p>
            </div>
            <div>
              <code className="px-2 py-1 bg-earth-200 dark:bg-earth-600 rounded text-earth-900 dark:text-white">Ctrl+S</code>
              <p className="text-earth-600 dark:text-earth-400 mt-1">Save</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NotificationSettings({ onSave }: { onSave: () => void }) {
  const { preferences, updatePreferences } = usePreferences();
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-earth-900 dark:text-white">Notifications</h2>
      <div>
        <label className="flex items-center gap-3 mb-3 cursor-pointer">
          <input
            type="checkbox"
            checked={preferences.email_digests_enabled}
            onChange={async (e) => {
              await updatePreferences({ email_digests_enabled: e.target.checked });
              onSave();
            }}
            className="w-5 h-5 rounded"
          />
          <span className="text-earth-700 dark:text-earth-300">Email digests</span>
        </label>
        {preferences.email_digests_enabled && (
          <div className="ml-8">
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
              Digest frequency
            </label>
            <select
              value={preferences.digest_frequency}
              onChange={async (e) => {
                await updatePreferences({ digest_frequency: e.target.value as 'daily' | 'weekly' | 'monthly' });
                onSave();
              }}
              className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-white"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        )}
      </div>
      <div className="pt-4 border-t border-earth-200 dark:border-earth-700">
        <h3 className="font-semibold text-earth-900 dark:text-white mb-3">Quiet Hours</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">Start time</label>
            <input
              type="time"
              value={preferences.quiet_hours_start || ''}
              onChange={async (e) => {
                await updatePreferences({
                  ...(e.target.value && { quiet_hours_start: e.target.value }),
                });
                onSave();
              }}
              className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">End time</label>
            <input
              type="time"
              value={preferences.quiet_hours_end || ''}
              onChange={async (e) => {
                await updatePreferences({
                  ...(e.target.value && { quiet_hours_end: e.target.value }),
                });
                onSave();
              }}
              className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductivitySettings({ onSave }: { onSave: () => void }) {
  const { preferences, updatePreferences } = usePreferences();
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-earth-900 dark:text-white">Productivity Settings</h2>
      <div>
        <label className="flex items-center gap-3 mb-3 cursor-pointer">
          <input
            type="checkbox"
            checked={preferences.enable_focus_timer}
            onChange={async (e) => {
              await updatePreferences({ enable_focus_timer: e.target.checked });
              onSave();
            }}
            className="w-5 h-5 rounded"
          />
          <span className="text-earth-700 dark:text-earth-300">Enable focus timer (Pomodoro)</span>
        </label>
        {preferences.enable_focus_timer && (
          <div className="ml-8 space-y-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                Focus duration (minutes)
              </label>
              <input
                type="number"
                value={preferences.focus_timer_duration}
                onChange={async (e) => {
                  await updatePreferences({ focus_timer_duration: parseInt(e.target.value) });
                  onSave();
                }}
                className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-white"
                min="1"
                max="60"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
                Break duration (minutes)
              </label>
              <input
                type="number"
                value={preferences.break_duration}
                onChange={async (e) => {
                  await updatePreferences({ break_duration: parseInt(e.target.value) });
                  onSave();
                }}
                className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-white"
                min="1"
                max="30"
              />
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.enable_break_reminders}
                onChange={async (e) => {
                  await updatePreferences({ enable_break_reminders: e.target.checked });
                  onSave();
                }}
                className="w-5 h-5 rounded"
              />
              <span className="text-earth-700 dark:text-earth-300">Show break reminders</span>
            </label>
          </div>
        )}
      </div>
    </div>
  );
}

function WorkflowSettings({ onSave }: { onSave: () => void }) {
  const { preferences, updatePreferences } = usePreferences();
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-earth-900 dark:text-white">Workflow Preferences</h2>
      <div>
        <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
          Default list view
        </label>
        <div className="flex gap-3">
          {(['grid', 'list', 'card'] as const).map(view => (
            <button
              key={view}
              onClick={async () => {
                await updatePreferences({ default_list_view: view });
                onSave();
              }}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                preferences.default_list_view === view
                  ? 'bg-blue-600 text-white'
                  : 'bg-earth-200 dark:bg-earth-700 text-earth-800 dark:text-earth-200'
              }`}
            >
              {view.charAt(0).toUpperCase() + view.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={preferences.auto_expand_details}
            onChange={async (e) => {
              await updatePreferences({ auto_expand_details: e.target.checked });
              onSave();
            }}
            className="w-5 h-5 rounded"
          />
          <span className="text-earth-700 dark:text-earth-300">Auto-expand item details</span>
        </label>
      </div>
      <div>
        <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">Focus mode</label>
        <select
          value={preferences.focus_mode}
          onChange={async (e) => {
            await updatePreferences({ focus_mode: e.target.value as any });
            onSave();
          }}
          className="w-full px-4 py-2 border border-earth-300 dark:border-earth-600 rounded-lg dark:bg-earth-700 dark:text-white"
        >
          <option value="balanced">Balanced - Show all features</option>
          <option value="quick_scan">Quick Scan - Minimize distractions</option>
          <option value="deep_dive">Deep Dive - Show everything</option>
        </select>
      </div>
    </div>
  );
}
