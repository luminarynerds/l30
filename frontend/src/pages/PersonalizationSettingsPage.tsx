'use client';

import { useState } from 'react';
import { DisplaySettings } from '../components/settings/DisplaySettings';
import { DashboardLayoutSettings } from '../components/settings/DashboardLayoutSettings';
import { FavoriteActionsSettings } from '../components/settings/FavoriteActionsSettings';
import { KeyboardShortcutsSettings } from '../components/settings/KeyboardShortcutsSettings';
import { NotificationSettings } from '../components/settings/NotificationSettings';
import { ProductivitySettings } from '../components/settings/ProductivitySettings';
import { WorkflowSettings } from '../components/settings/WorkflowSettings';

interface Tab {
  id: string;
  label: string;
  component: React.ComponentType;
}

export default function PersonalizationSettingsPage() {
  const [activeTab, setActiveTab] = useState('display');

  const tabs: Tab[] = [
    { id: 'display', label: 'Display & Theme', component: DisplaySettings },
    {
      id: 'dashboard',
      label: 'Dashboard Layout',
      component: DashboardLayoutSettings,
    },
    {
      id: 'actions',
      label: 'Favorite Actions',
      component: FavoriteActionsSettings,
    },
    {
      id: 'keyboard',
      label: 'Keyboard Shortcuts',
      component: KeyboardShortcutsSettings,
    },
    { id: 'notifications', label: 'Notifications', component: NotificationSettings },
    {
      id: 'productivity',
      label: 'Productivity',
      component: ProductivitySettings,
    },
    { id: 'workflow', label: 'Workflow', component: WorkflowSettings },
  ];

  const activeTabData = tabs.find((tab) => tab.id === activeTab);
  const ActiveComponent = activeTabData?.component;

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-earth-900 dark:text-white mb-8">
          Personalization Settings
        </h1>

        <section className="mb-6 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-800 p-5">
          <h2 className="text-lg font-semibold text-earth-900 dark:text-white mb-2">
            Build an interface that works for you
          </h2>
          <p className="text-sm text-earth-600 dark:text-earth-300 mb-4">
            Control over your tools reduces frustration. Make LSC adapt to your
            habits, priorities, and workflow.
          </p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm text-earth-700 dark:text-earth-300 list-disc list-inside">
            <li>Customize dashboard layout</li>
            <li>Pin favorite actions</li>
            <li>Set keyboard shortcut preferences</li>
            <li>Respect notification preferences and quiet hours</li>
            <li>Choose dark mode, light mode, and font size</li>
            <li>Tune workflow and personal productivity settings</li>
          </ul>
        </section>

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-3">
            <nav className="space-y-2 bg-white dark:bg-earth-800 rounded-lg p-4 sticky top-4">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-earth-100 dark:bg-earth-800 text-earth-900 dark:text-earth-200'
                      : 'text-earth-600 dark:text-earth-300 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="col-span-9">
            <div className="bg-white dark:bg-earth-800 rounded-lg p-8">
              {ActiveComponent && <ActiveComponent />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
