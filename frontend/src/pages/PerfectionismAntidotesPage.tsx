// Perfectionism Antidotes Page
// Provides tools and resources to help users overcome perfectionism.

import React, { useState, useEffect } from 'react';
import { API_BASE } from '@/api/types'

interface Antidote {
  id: number;
  type: string;
  title: string;
  description: string;
  reminder_text: string;
  advice: string;
  example_scenario: string;
  color_code: string;
}

interface Milestone {
  id: number;
  title: string;
  what_happened: string;
  is_celebrated: boolean;
}

export default function PerfectionismAntidotesPage() {
  const [antidotes, setAntidotes] = useState<Antidote[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [selectedAntidote, setSelectedAntidote] = useState<Antidote | null>(null);
  const [tab, setTab] = useState<'antidotes' | 'milestones' | 'sessions'>('antidotes');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAntidotes();
    fetchMilestones();
  }, []);

  const fetchAntidotes = async () => {
    try {
      const res = await fetch(`${API_BASE}/perfectionism-antidotes/antidotes`);
      if (res.ok) {
        const data = await res.json();
        setAntidotes(data.antidotes);
      }
    } catch (error) {
      console.error('Error fetching antidotes:', error);
    }
  };

  const fetchMilestones = async () => {
    try {
      const res = await fetch(`${API_BASE}/perfectionism-antidotes/milestones`);
      if (res.ok) {
        const data = await res.json();
        setMilestones(data.milestones);
      }
    } catch (error) {
      console.error('Error fetching milestones:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyAntidote = async (antidoteId: number, action: string) => {
    try {
      const res = await fetch(
        `${API_BASE}/perfectionism-antidotes/user/antidotes/${antidoteId}/track?action=${action}`,
        { method: 'POST' }
      );
      if (res.ok) {
        console.log(`Antidote ${action}`);
      }
    } catch (error) {
      console.error('Error applying antidote:', error);
    }
  };

  const handleCelebrateMilestone = async (milestoneId: number) => {
    try {
      const res = await fetch(
        `${API_BASE}/perfectionism-antidotes/milestones/${milestoneId}/celebrate`,
        { method: 'POST' }
      );
      if (res.ok) {
        fetchMilestones();
      }
    } catch (error) {
      console.error('Error celebrating milestone:', error);
    }
  };

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-earth-900 dark:text-earth-50 mb-2">
            Perfectionism Antidotes
          </h1>
          <p className="text-xl text-earth-600 dark:text-earth-300">
            Permission to be human. Embrace progress over perfection.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b">
          {(['antidotes', 'milestones', 'sessions'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-3 font-medium ${
                tab === t
                  ? 'border-b-2 border-lsc-orange/50 text-lsc-orange dark:text-lsc-orange-light'
                  : 'text-earth-600 hover:text-earth-900 dark:text-earth-50 dark:hover:text-earth-100'
              }`}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* Content */}
        {tab === 'antidotes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {antidotes.map((antidote) => (
              <div
                key={antidote.id}
                className="bg-white dark:bg-earth-800 rounded-lg shadow p-6 hover:shadow-lg transition"
                style={{ borderTop: `4px solid ${antidote.color_code}` }}
              >
                <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-2">
                  {antidote.title}
                </h3>
                <p className="text-earth-600 dark:text-earth-300 mb-4">{antidote.description}</p>
                <div className="bg-earth-50 dark:bg-earth-800/20 p-4 rounded mb-4 border-l-4 border-earth-400">
                  <p className="text-sm font-semibold text-earth-900 dark:text-earth-50 mb-1">Reminder:</p>
                  <p className="text-earth-700 dark:text-earth-200">{antidote.reminder_text}</p>
                </div>
                {antidote.advice && (
                  <div className="mb-4">
                    <p className="text-sm font-semibold text-earth-900 dark:text-earth-50 mb-1">Advice:</p>
                    <p className="text-sm text-earth-700 dark:text-earth-200">{antidote.advice}</p>
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApplyAntidote(antidote.id, 'acknowledged')}
                    className="flex-1 bg-earth-500 hover:bg-lsc-orange text-white py-2 rounded"
                  >
                    Got It
                  </button>
                  <button
                    onClick={() => handleApplyAntidote(antidote.id, 'applied')}
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 rounded"
                  >
                    Applying
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'milestones' && (
          <div className="space-y-4">
            {milestones.length === 0 ? (
              <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-8 text-center">
                <p className="text-earth-600 dark:text-earth-300 text-lg">
                  No milestones yet. Celebrate your progress by recording achievements!
                </p>
              </div>
            ) : (
              milestones.map((milestone) => (
                <div
                  key={milestone.id}
                  className="bg-white dark:bg-earth-800 rounded-lg shadow p-6 border-l-4 border-green-400"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50">
                        {milestone.title}
                      </h3>
                      <p className="text-earth-600 dark:text-earth-300 mt-2">{milestone.what_happened}</p>
                    </div>
                    {!milestone.is_celebrated && (
                      <button
                        onClick={() => handleCelebrateMilestone(milestone.id)}
                        className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded"
                      >
                        🎉 Celebrate
                      </button>
                    )}
                    {milestone.is_celebrated && (
                      <span className="text-2xl">🎉</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'sessions' && (
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-8">
            <h2 className="text-2xl font-bold text-earth-900 dark:text-earth-50 mb-4">
              Coaching Sessions
            </h2>
            <p className="text-earth-600 dark:text-earth-300 mb-6">
              Work with a coach or mentor to overcome perfectionism challenges.
            </p>
            <button className="bg-earth-500 hover:bg-lsc-orange text-white px-6 py-3 rounded-lg font-semibold">
              Schedule a Session
            </button>
          </div>
        )}
      </div>
    </div>
  );
}