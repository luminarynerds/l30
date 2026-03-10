import React, { useState, useEffect } from 'react';
import { Heart, Lightbulb, BarChart3 } from 'lucide-react';
import { PTOBalanceCard } from '../components/pto/PTOBalanceCard';
import { PTORequestForm } from '../components/pto/PTORequestForm';
import { PTOCalendarView } from '../components/pto/PTOCalendarView';
import { useAuth } from '../contexts/AuthContext';
import { getPTOBalance, getPTORequests, createPTORequest } from '@/api/pto-api';
import toast from 'react-hot-toast';

interface PTOBalance {
  id: number;
  pto_type: string;
  annual_allotment: number;
  accrued_days: number;
  used_days: number;
  pending_days: number;
  carryover_days: number;
  year: number;
}

interface PTORequest {
  id: number;
  user_id: number;
  start_date: string;
  end_date: string;
  status: string;
  pto_type: string;
  reason?: string;
}

export const PTOManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'request' | 'calendar'>('overview');
  const [balances, setBalances] = useState<PTOBalance[]>([]);
  const [requests, setRequests] = useState<PTORequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const { token } = useAuth();

  useEffect(() => {
    // Load PTO data
    if (token) {
      loadPTOData();
    }
  }, [token]);

  const loadPTOData = async () => {
    if (!token) {
      toast.error('Please sign in to view PTO information');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const [balancesData, requestsData] = await Promise.all([
        getPTOBalance(token),
        getPTORequests(token),
      ]);
      setBalances(balancesData);
      setRequests(requestsData);
    } catch (error: any) {
      console.error('Failed to load PTO data:', error);
      toast.error(error?.message || 'Failed to load PTO data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestSubmit = async (data: any) => {
    if (!token) {
      toast.error('Please sign in to submit a PTO request');
      throw new Error('Not authenticated');
    }

    try {
      await createPTORequest(token, data);
      toast.success('PTO request submitted successfully');
      setShowForm(false);
      await loadPTOData();
    } catch (error: any) {
      console.error('Failed to submit request:', error);
      toast.error(error?.message || 'Failed to submit PTO request');
      throw error;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-earth-50 to-earth-100 dark:from-earth-900 dark:to-earth-800">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-4 mb-4">
            <Heart className="w-8 h-8" />
            <h1 className="text-4xl font-bold">Time Off Management</h1>
          </div>
          <p className="text-lg text-indigo-100 max-w-2xl">
            Taking time off is essential, not optional. We're committed to a culture where rest is valued,
            coverage is manageable, and you return refreshed.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Key Messages */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <div className="bg-white dark:bg-earth-800 rounded-lg p-6 shadow-md border-l-4 border-green-500">
            <div className="flex items-start gap-3">
              <Heart className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-1">You Deserve Rest</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">
                  Time off isn't a sign of weakness-it's how we stay healthy, creative, and effective.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-earth-800 rounded-lg p-6 shadow-md border-l-4 border-lsc-orange/50">
            <div className="flex items-start gap-3">
              <Lightbulb className="w-6 h-6 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-1">Coverage is Manageable</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">
                  We plan ahead to ensure your time off doesn't stress the team. We've got this covered.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-earth-800 rounded-lg p-6 shadow-md border-l-4 border-purple-500">
            <div className="flex items-start gap-3">
              <BarChart3 className="w-6 h-6 text-purple-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-semibold text-earth-900 dark:text-earth-50 mb-1">Return Refreshed</h3>
                <p className="text-sm text-earth-600 dark:text-earth-300">
                  Gradual inbox return helps you ease back in without being buried by messages.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 border-b border-earth-200 dark:border-earth-700">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-6 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'overview'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-earth-600 hover:text-earth-900 dark:text-earth-50 dark:hover:text-earth-100'
            }`}
          >
            Balance & Overview
          </button>
          <button
            onClick={() => setActiveTab('request')}
            className={`px-6 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'request'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-earth-600 hover:text-earth-900 dark:text-earth-50 dark:hover:text-earth-100'
            }`}
          >
            Request Time Off
          </button>
          <button
            onClick={() => setActiveTab('calendar')}
            className={`px-6 py-3 font-medium border-b-2 transition-colors ${
              activeTab === 'calendar'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-earth-600 hover:text-earth-900 dark:text-earth-50 dark:hover:text-earth-100'
            }`}
          >
            Calendar
          </button>
        </div>

        {/* Tab Content */}
        <div>
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                {balances.map(balance => (
                  <PTOBalanceCard
                    key={balance.id}
                    balance={balance}
                    isLoading={isLoading}
                    onRequestClick={() => setActiveTab('request')}
                  />
                ))}
              </div>

              {balances.length === 0 && !isLoading && (
                <div className="bg-white dark:bg-earth-800 rounded-lg p-12 text-center">
                  <Heart className="w-12 h-12 text-earth-300 mx-auto mb-4" />
                  <p className="text-earth-600 dark:text-earth-300 mb-4">No PTO balance information available yet.</p>
                  <button
                    onClick={() => setActiveTab('request')}
                    className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                  >
                    Request Time Off
                  </button>
                </div>
              )}

              {/* Upcoming PTO */}
              {requests.length > 0 && (
                <div className="bg-white dark:bg-earth-800 rounded-lg p-6 shadow-md">
                  <h2 className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-4">Your Scheduled Time Off</h2>
                  <div className="space-y-3">
                    {requests
                      .filter(r => r.status === 'approved')
                      .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())
                      .slice(0, 5)
                      .map(request => (
                        <div
                          key={request.id}
                          className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-indigo-200 dark:border-indigo-800"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-semibold text-earth-900 dark:text-earth-50 capitalize">
                                {request.pto_type} • {new Date(request.start_date).toLocaleDateString()} to {new Date(request.end_date).toLocaleDateString()}
                              </p>
                              {request.reason && <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">{request.reason}</p>}
                            </div>
                            <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-full text-xs font-medium">
                              Approved
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Request Tab */}
          {activeTab === 'request' && (
            <div className="max-w-2xl mx-auto">
              <PTORequestForm
                onSubmit={handleRequestSubmit}
                isLoading={isLoading}
                onCancel={() => setActiveTab('overview')}
              />
            </div>
          )}

          {/* Calendar Tab */}
          {activeTab === 'calendar' && (
            <PTOCalendarView requests={requests} isTeamView={false} />
          )}
        </div>

        {/* Tips Section */}
        <div className="mt-16 grid md:grid-cols-2 gap-8">
          <div className="bg-white dark:bg-earth-800 rounded-lg p-6 shadow-md">
            <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-4">Planning Tips</h3>
            <ul className="space-y-3 text-sm text-earth-700 dark:text-earth-200">
              <li className="flex gap-3">
                <span className="text-indigo-600 font-bold">•</span>
                <span><strong>Plan ahead:</strong> Give your team notice to arrange coverage</span>
              </li>
              <li className="flex gap-3">
                <span className="text-indigo-600 font-bold">•</span>
                <span><strong>Document tasks:</strong> Help with the handoff by noting what needs attention</span>
              </li>
              <li className="flex gap-3">
                <span className="text-indigo-600 font-bold">•</span>
                <span><strong>Set an auto-reply:</strong> Let people know when you'll be back</span>
              </li>
              <li className="flex gap-3">
                <span className="text-indigo-600 font-bold">•</span>
                <span><strong>Truly unplug:</strong> Don't check work emails while away</span>
              </li>
            </ul>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-6 shadow-md border border-purple-200 dark:border-purple-800">
            <h3 className="text-lg font-bold text-earth-900 dark:text-earth-50 mb-4">Celebrate Your Rest</h3>
            <p className="text-sm text-earth-700 dark:text-earth-200 mb-4">
              Taking time off isn't a luxury-it's necessary for:
            </p>
            <ul className="space-y-2 text-sm text-earth-700 dark:text-earth-200">
              <li>✓ Mental health and stress relief</li>
              <li>✓ Creativity and problem-solving</li>
              <li>✓ Work-life balance and relationships</li>
              <li>✓ Long-term career sustainability</li>
              <li>✓ Preventing burnout</li>
            </ul>
            <p className="text-xs text-earth-600 dark:text-earth-300 mt-4 italic">
              "When you take time off, you're investing in being a better version of yourself-and that benefits everyone."
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
