import * as Sentry from "@sentry/browser"
/**
 * Learner Dashboard Page
 *
 * Main dashboard for literacy learners showing:
 * - Current proficiency level and progress
 * - Upcoming sessions
 * - Active goals and milestones
 * - Recommended resources
 * - Quick actions
 */

import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { API_BASE } from '@/api/types';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { BookOpen, Target, Calendar, Award, Zap } from 'lucide-react';
import { useTranslation } from '@/i18n'

interface LearnerDashboardData {
  learnerId: number;
  currentLevel: string;
  totalHoursAttended: number;
  totalSessionsCompleted: number;
  latestScore: number;
  improvementPercentage: number;
  completedGoals: number;
  activeGoals: number;
  readingSpeedWpm: number;
}

interface UpcomingSession {
  id: number;
  scheduledDate: string;
  startTime: string;
  tutorName: string;
  location: string;
}

interface ActiveGoal {
  id: number;
  goalStatement: string;
  targetLevel: string;
  progressPercentage: number;
  daysRemaining: number;
}

interface RecommendedResource {
  id: number;
  title: string;
  type: string;
  author: string;
  level: string;
  score: number;
}

export const LearnerDashboardPage: React.FC = () => {
  const { t } = useTranslation()
  const { learnerId } = useParams<{ learnerId: string }>();
  const [learnerData, setLearnerData] = useState<LearnerDashboardData | null>(null);
  const [upcomingSessions, setUpcomingSessions] = useState<UpcomingSession[]>([]);
  const [activeGoals, setActiveGoals] = useState<ActiveGoal[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendedResource[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch learner progress
        const progressRes = await fetch(`${API_BASE}/literacy/learners/${learnerId}/progress`);
        const progress = await progressRes.json();
        setLearnerData(progress);

        // Fetch upcoming sessions from API
        const sessionsRes = await fetch(
          `${API_BASE}/literacy/sessions?learner_id=${learnerId}&status=scheduled&limit=10`
        );
        if (sessionsRes.ok) {
          const sessions = await sessionsRes.json();
          setUpcomingSessions(
            sessions.map((s: any) => ({
              id: s.id,
              scheduledDate: s.scheduled_date,
              startTime: s.start_time,
              tutorName: s.tutor_name || 'Your Tutor',
              location: s.is_remote ? `Remote${s.meeting_url ? ' (Zoom)' : ''}` : (s.location || 'Library')
            }))
          );
        } else {
          setUpcomingSessions([]);
        }

        // Fetch active goals
        const goalsRes = await fetch(`${API_BASE}/literacy/learners/${learnerId}/goals`);
        const goals = await goalsRes.json();
        setActiveGoals(goals.filter((g: any) => g.status === 'active').slice(0, 3));

        // Fetch recommendations
        const recsRes = await fetch(`${API_BASE}/literacy/learners/${learnerId}/recommendations`);
        const recs = await recsRes.json();
        setRecommendations(recs.slice(0, 5));

        setLoading(false);
      } catch (error) {
        Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
        setLoading(false);
      }
    };

    if (learnerId) {
      fetchDashboardData();
    }
  }, [learnerId]);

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

  return (
    <div className="min-h-screen bg-earth-50 dark:bg-earth-900">
      {/* Header */}
      <div className="bg-white dark:bg-earth-800 shadow">
        <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50">Welcome Back!</h1>
          <p className="mt-2 text-earth-600 dark:text-earth-300">{t('learnerDashboard.yourLiteracyLearningJourneyContinues')}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* Level and Progress Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {/* Current Level Card */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">Current Level</p>
                <p className="text-3xl font-bold text-brand-accent dark:text-brand-accent-light mt-2">
                  {learnerData?.currentLevel?.replace(/_/g, ' ').toUpperCase()}
                </p>
              </div>
              <BookOpen className="h-12 w-12 text-earth-300" />
            </div>
          </div>

          {/* Hours Attended Card */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">Total Hours</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {Math.round(learnerData?.totalHoursAttended || 0)}
                </p>
              </div>
              <Zap className="h-12 w-12 text-green-300" />
            </div>
          </div>

          {/* Sessions Completed Card */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">Sessions</p>
                <p className="text-3xl font-bold text-purple-600 mt-2">
                  {learnerData?.totalSessionsCompleted}
                </p>
              </div>
              <Calendar className="h-12 w-12 text-purple-300" />
            </div>
          </div>

          {/* Goals Completed Card */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-earth-600 dark:text-earth-300 text-sm font-medium">Goals Completed</p>
                <p className="text-3xl font-bold text-amber-600 mt-2">
                  {learnerData?.completedGoals}
                </p>
              </div>
              <Award className="h-12 w-12 text-amber-300" />
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Progress Chart */}
          <div className="lg:col-span-2 bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4">Progress Over Time</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={
                learnerData?.latestScore != null
                  ? [{ month: 'Current', score: learnerData.latestScore }]
                  : []
              }>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#2563eb" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Quick Stats */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4">Quick Stats</h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-1">
                  <p className="text-earth-700 dark:text-earth-200 font-medium">Improvement</p>
                  <p className="text-earth-900 dark:text-earth-50 font-bold">{learnerData?.improvementPercentage}%</p>
                </div>
                <div className="bg-earth-200 dark:bg-earth-600 rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full"
                    style={{ width: `${Math.min(learnerData?.improvementPercentage || 0, 100)}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <p className="text-earth-700 dark:text-earth-200 font-medium mb-2">Reading Speed</p>
                <p className="text-2xl font-bold text-brand-accent dark:text-brand-accent-light">{learnerData?.readingSpeedWpm} WPM</p>
              </div>

              <div>
                <p className="text-earth-700 dark:text-earth-200 font-medium mb-2">Active Goals</p>
                <p className="text-2xl font-bold text-purple-600">{learnerData?.activeGoals}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Sessions */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4 flex items-center">
              <Calendar className="h-6 w-6 mr-2 text-brand-accent dark:text-brand-accent-light" />
              Upcoming Sessions
            </h2>
            <div className="space-y-4">
              {upcomingSessions.length > 0 ? (
                upcomingSessions.map((session) => (
                  <div key={session.id} className="border border-earth-200 dark:border-earth-700 rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold text-earth-900 dark:text-earth-50">{session.tutorName}</p>
                        <p className="text-earth-600 dark:text-earth-300 text-sm">{session.scheduledDate} at {session.startTime}</p>
                        <p className="text-earth-600 dark:text-earth-300 text-sm mt-1">{session.location}</p>
                      </div>
                      <button className="px-3 py-1 bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light rounded text-sm font-medium hover:bg-earth-200">
                        View Details
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-earth-600 dark:text-earth-300">{t('learnerDashboard.noUpcomingSessionsScheduled')}</p>
              )}
            </div>
          </div>

          {/* Active Goals */}
          <div className="bg-white dark:bg-earth-800 rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4 flex items-center">
              <Target className="h-6 w-6 mr-2 text-green-600" />
              Active Learning Goals
            </h2>
            <div className="space-y-4">
              {activeGoals.length > 0 ? (
                activeGoals.map((goal) => (
                  <div key={goal.id} className="border border-earth-200 dark:border-earth-700 rounded-lg p-4">
                    <p className="font-semibold text-earth-900 dark:text-earth-50 mb-2">{goal.goalStatement}</p>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <p className="text-earth-600 dark:text-earth-300">Progress</p>
                        <p className="text-earth-900 dark:text-earth-50 font-medium">{goal.progressPercentage}%</p>
                      </div>
                      <div className="bg-earth-200 dark:bg-earth-600 rounded-full h-2">
                        <div
                          className="bg-green-500 h-2 rounded-full"
                          style={{ width: `${goal.progressPercentage}%` }}
                        ></div>
                      </div>
                      <p className="text-earth-600 dark:text-earth-300 text-xs">{goal.daysRemaining} days remaining</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-earth-600 dark:text-earth-300">No active goals. <span className="text-brand-accent dark:text-brand-accent-light">Create one</span></p>
              )}
            </div>
          </div>
        </div>

        {/* Recommended Resources */}
        <div className="mt-8 bg-white dark:bg-earth-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4">Recommended for You</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {recommendations.map((resource) => (
              <div key={resource.id} className="border border-earth-200 dark:border-earth-700 rounded-lg p-4 hover:shadow-lg transition-shadow">
                <p className="font-semibold text-earth-900 dark:text-earth-50 text-sm mb-2">{resource.title}</p>
                <p className="text-earth-600 dark:text-earth-300 text-xs mb-1">{resource.author}</p>
                <div className="flex justify-between items-center text-xs mb-2">
                  <span className="bg-earth-100 dark:bg-earth-800/30 text-brand-accent dark:text-brand-accent-light px-2 py-1 rounded">{resource.level}</span>
                  <span className="text-yellow-500">★ {resource.score.toFixed(1)}</span>
                </div>
                <button className="w-full px-3 py-2 bg-brand-accent text-white rounded text-sm font-medium hover:bg-brand-accent/90">
                  View
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearnerDashboardPage;