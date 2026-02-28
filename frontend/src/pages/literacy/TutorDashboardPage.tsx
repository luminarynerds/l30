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
import { Users, Clock, TrendingUp, Star, Plus } from 'lucide-react';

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
  const { tutorId } = useParams<{ tutorId: string }>();
  const [tutorStats, setTutorStats] = useState<TutorStats | null>(null);
  const [assignedLearners, setAssignedLearners] = useState<AssignedLearner[]>([]);
  const [upcomingSessions, setUpcomingSessions] = useState<UpcomingSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch tutor profile (placeholder data for demo)
        setTutorStats({
          tutorId: parseInt(tutorId || '1'),
          totalLearnersAssigned: 4,
          totalHoursTaught: 64.5,
          averageRating: 4.8,
          completedSessions: 32
        });

        // Fetch assigned learners
        setAssignedLearners([
          {
            id: 1,
            name: 'Maria Garcia',
            currentLevel: 'Beginning',
            nextSessionDate: '2026-02-27',
            nextSessionTime: '10:00',
            hoursWithTutor: 12.5
          },
          {
            id: 2,
            name: 'John Smith',
            currentLevel: 'Intermediate',
            nextSessionDate: '2026-02-28',
            nextSessionTime: '14:00',
            hoursWithTutor: 18.0
          },
          {
            id: 3,
            name: 'Lisa Chen',
            currentLevel: 'Emergent',
            nextSessionDate: '2026-03-01',
            nextSessionTime: '10:30',
            hoursWithTutor: 8.5
          },
          {
            id: 4,
            name: 'David Johnson',
            currentLevel: 'Beginning',
            nextSessionDate: '2026-03-02',
            nextSessionTime: '15:00',
            hoursWithTutor: 25.5
          }
        ]);

        // Fetch upcoming sessions
        setUpcomingSessions([
          {
            id: 1,
            learnerName: 'Maria Garcia',
            scheduledDate: '2026-02-27',
            startTime: '10:00',
            duration: 60,
            location: 'Main Library - Room 202',
            learnerLevel: 'Beginning'
          },
          {
            id: 2,
            learnerName: 'John Smith',
            scheduledDate: '2026-02-28',
            startTime: '14:00',
            duration: 60,
            location: 'Remote (Zoom)',
            learnerLevel: 'Intermediate'
          },
          {
            id: 3,
            learnerName: 'Lisa Chen',
            scheduledDate: '2026-03-01',
            startTime: '10:30',
            duration: 60,
            location: 'Main Library - Room 202',
            learnerLevel: 'Emergent'
          }
        ]);

        setLoading(false);
      } catch (error) {
        console.error('Failed to fetch tutor dashboard data:', error);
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
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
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
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-earth-900 dark:text-earth-50">Tutor Dashboard</h1>
              <p className="mt-2 text-earth-600 dark:text-earth-300">Manage your learners and sessions</p>
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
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
                <p className="text-3xl font-bold text-blue-600 mt-2">
                  {tutorStats?.totalLearnersAssigned}
                </p>
              </div>
              <Users className="h-12 w-12 text-blue-300" />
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
                        <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded">
                          {learner.currentLevel}
                        </span>
                        <span>{learner.hoursWithTutor} hours</span>
                        <span>Next: {learner.nextSessionDate}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-sm font-medium hover:bg-blue-200">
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
              <button className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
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
            <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-blue-900 dark:text-blue-200 font-medium mb-2">Need Help?</p>
              <p className="text-xs text-blue-700 dark:text-blue-300 mb-3">
                Check out the tutor guides and best practices
              </p>
              <button className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-300 font-medium">
                View Guides →
              </button>
            </div>
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div className="mt-8 bg-white dark:bg-earth-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-earth-900 dark:text-earth-50 mb-4">Upcoming Sessions (Next 7 Days)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {upcomingSessions.map((session) => (
              <div key={session.id} className="border-2 border-blue-200 dark:border-blue-800 rounded-lg p-4 bg-blue-50 dark:bg-blue-900/20">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-bold text-earth-900 dark:text-earth-50">{session.learnerName}</p>
                    <p className="text-sm text-earth-600 dark:text-earth-300">{session.scheduledDate} at {session.startTime}</p>
                  </div>
                  <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2 py-1 rounded text-xs font-medium">
                    {session.learnerLevel}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-earth-700 dark:text-earth-200 mb-4">
                  <p>📍 {session.location}</p>
                  <p>⏱️ {session.duration} minutes</p>
                </div>
                <button className="w-full px-3 py-2 bg-blue-600 text-white rounded font-medium text-sm hover:bg-blue-700">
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
