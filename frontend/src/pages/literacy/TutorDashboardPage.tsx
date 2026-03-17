import * as Sentry from "@sentry/browser"
/**
 * Tutor Dashboard Page
 *
 * Main dashboard for literacy tutors showing:
 * - Current learner assignments
 * - Upcoming sessions
 * - Learner progress overview
 * - Hours and statistics
 * - Quick actions
 */

import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { API_BASE } from '@/api/types';
import { Users, Clock, TrendingUp, Star, Plus } from 'lucide-react';
import { useTranslation } from '@/i18n'

interface TutorStats {
  tutorId: number;
  totalLearnersAssigned: number;
  totalHoursTaught: number;
  averageRating: number;
  completedSessions: number;
}

interface AssignedLearner {
  id: number;
  name: string;
  currentLevel: string;
  nextSessionDate: string;
  nextSessionTime: string;
  hoursWithTutor: number;
}

interface UpcomingSession {
  id: number;
  learnerName: string;
  scheduledDate: string;
  startTime: string;
  duration: number;
  location: string;
  learnerLevel: string;
}

export const TutorDashboardPage: React.FC = () => {
  const { t } = useTranslation()
  const { tutorId } = useParams<{ tutorId: string }>();
  const [tutorStats, setTutorStats] = useState<TutorStats | null>(null);
  const [assignedLearners, setAssignedLearners] = useState<AssignedLearner[]>([]);
  const [upcomingSessions, setUpcomingSessions] = useState<UpcomingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch tutor profile from API
        const tutorRes = await fetch(`${API_BASE}/literacy/tutors/${tutorId}`);
        if (!tutorRes.ok) throw new Error('Failed to load tutor profile');
        const tutorProfile = await tutorRes.json();

        setTutorStats({
          tutorId: tutorProfile.id,
          totalLearnersAssigned: tutorProfile.total_learners_taught ?? 0,
          totalHoursTaught: tutorProfile.total_hours_taught ?? 0,
          averageRating: tutorProfile.average_learner_satisfaction
            ? parseFloat(tutorProfile.average_learner_satisfaction)
            : 0,
          completedSessions: tutorProfile.completed_sessions ?? 0
        });

        // Fetch matches to find assigned learners
        const matchesRes = await fetch(
          `${API_BASE}/literacy/sessions?tutor_id=${tutorId}&limit=50`
        );
        if (matchesRes.ok) {
          const sessions = await matchesRes.json();

          // Build upcoming sessions from API data
          const now = new Date().toISOString().split('T')[0];
          const upcoming = sessions
            .filter((s: any) => s.scheduled_date >= now && s.status !== 'cancelled')
            .slice(0, 10)
            .map((s: any) => ({
              id: s.id,
              learnerName: s.learner_name || `Learner`,
              scheduledDate: s.scheduled_date,
              startTime: s.start_time,
              duration: s.duration_minutes || 60,
              location: s.is_remote ? `Remote${s.meeting_url ? ' (Zoom)' : ''}` : (s.location || 'Library'),
              learnerLevel: s.learner_level || ''
            }));
          setUpcomingSessions(upcoming);
        }

        // Fetch learners linked to this tutor via the search/listing endpoints
        // The matches endpoint links tutors to learners
        const learnersRes = await fetch(
          `${API_BASE}/literacy/sessions?tutor_id=${tutorId}&status=scheduled&limit=20`
        );
        if (learnersRes.ok) {
          const learnerSessions = await learnersRes.json();

          // Group by unique learner to build assigned learner list
          const learnerMap = new Map<number, AssignedLearner>();
          for (const s of learnerSessions) {
            if (s.match_id && !learnerMap.has(s.match_id)) {
              learnerMap.set(s.match_id, {
                id: s.match_id,
                name: s.learner_name || `Learner ${s.match_id}`,
                currentLevel: s.learner_level || 'Unknown',
                nextSessionDate: s.scheduled_date,
                nextSessionTime: s.start_time,
                hoursWithTutor: 0
              });
            }
          }
          setAssignedLearners(Array.from(learnerMap.values()));
        }

        setLoading(false);
      } catch (err) {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
        setLoading(false);
      }
    };

    if (tutorId) {
      fetchDashboardData();
    }
  }, [tutorId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-accent mx-auto mb-4"></div>
          <p className="text-earth-600 dark:text-earth-300">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400 mb-2">{t('tutorDashboard.unableToLoadDashboard')}</p>
          <p className="text-earth-600 dark:text-earth-300 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      {/* Header */}
      <div className="bg-white dark:bg-earth-800 shadow">
        <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50">Tutor Dashboard</h1>
              <p className="mt-2 text-earth-600 dark:text-earth-300">{t('tutorDashboard.manageYourLearnersAndSessions')}</p>
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90">
              <Plus className="h-5 w-5" />
              New Session
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {/* Learners Card */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">Assigned Learners</p>
                <p className="text-3xl font-bold text-brand-accent dark:text-brand-accent-light mt-2">
                  {tutorStats?.totalLearnersAssigned}
                </p>
              </div>
              <Users className="h-12 w-12 text-earth-300" />
            </div>
          </div>

          {/* Hours Card */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">Total Hours Taught</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {tutorStats?.totalHoursTaught}
                </p>
              </div>
              <Clock className="h-12 w-12 text-green-300" />
            </div>
          </div>

          {/* Sessions Card */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">Sessions Completed</p>
                <p className="text-3xl font-bold text-purple-600 mt-2">
                  {tutorStats?.completedSessions}
                </p>
              </div>
              <TrendingUp className="h-12 w-12 text-purple-300" />
            </div>
          </div>

          {/* Rating Card */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">Learner Rating</p>
                <div className="flex items-center mt-2">
                  <p className="text-3xl font-bold text-amber-600">{tutorStats?.averageRating}</p>
                  <Star className="h-6 w-6 text-amber-400 ml-1 fill-amber-400" />
                </div>
              </div>
              <Star className="h-12 w-12 text-amber-300" />
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Assigned Learners */}
          <div className="lg:col-span-2 bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4">Your Learners</h2>
            <div className="space-y-3">
              {assignedLearners.map((learner) => (
                <div key={learner.id} className="border border-earth-200 dark:border-earth-700 rounded-lg p-4 hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 transition-colors">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-semibold text-earth-900 dark:text-earth-50">{learner.name}</p>
                      <div className="flex gap-4 mt-2 text-sm text-earth-600 dark:text-earth-300">
                        <span className="bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light px-2 py-1 rounded">
                          {learner.currentLevel}
                        </span>
                        <span>{learner.hoursWithTutor} hours</span>
                        <span>Next: {learner.nextSessionDate}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button className="px-3 py-1 bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light rounded text-sm font-medium hover:bg-earth-200">
                        Profile
                      </button>
                      <button className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-sm font-medium hover:bg-green-200">
                        Log Session
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6 h-fit">
            <h2 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <button className="w-full px-4 py-2 bg-brand-accent text-white rounded-lg hover:bg-brand-accent/90 font-medium">
                Schedule New Session
              </button>
              <button className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium">
                Log Session Notes
              </button>
              <button className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium">
                View Learner Progress
              </button>
              <button className="w-full px-4 py-2 border-2 border-earth-300 dark:border-earth-500 text-earth-700 dark:text-earth-200 rounded-lg hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 font-medium">
                My Training Records
              </button>
            </div>

            {/* Support */}
            <div className="mt-6 p-4 bg-earth-50 dark:bg-earth-800/20 rounded-lg border border-earth-200 dark:border-earth-700">
              <p className="text-sm text-earth-900 dark:text-brand-accent-light/80 font-medium mb-2">Need Help?</p>
              <p className="text-xs text-brand-accent dark:text-brand-accent-light mb-3">
                Check out the tutor guides and best practices
              </p>
              <button className="text-sm text-brand-accent dark:text-brand-accent-light hover:text-brand-accent dark:text-brand-accent-light font-medium">
                View Guides →
              </button>
            </div>
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div className="mt-8 bg-white dark:bg-earth-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4">{t('tutorDashboard.upcomingSessionsNextDays')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcomingSessions.map((session) => (
              <div key={session.id} className="border-2 border-earth-200 dark:border-earth-700 rounded-lg p-4 bg-earth-50 dark:bg-earth-800/20">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-bold text-earth-900 dark:text-earth-50">{session.learnerName}</p>
                    <p className="text-sm text-earth-600 dark:text-earth-300">{session.scheduledDate} at {session.startTime}</p>
                  </div>
                  <span className="bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light px-2 py-1 rounded text-xs font-medium">
                    {session.learnerLevel}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-earth-700 dark:text-earth-200 mb-4">
                  <p>📍 {session.location}</p>
                  <p>⏱️ {session.duration} minutes</p>
                </div>
                <button className="w-full px-3 py-2 bg-brand-accent text-white rounded font-medium text-sm hover:bg-brand-accent/90">
                  Log This Session
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TutorDashboardPage;
