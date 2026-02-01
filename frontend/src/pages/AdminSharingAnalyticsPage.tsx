/**
 * Admin Sharing Analytics Page
 * Displays the social sharing analytics dashboard for staff+ users
 */

import React from 'react';
import SharingAnalyticsDashboard from '../components/admin/SharingAnalyticsDashboard';

const AdminSharingAnalyticsPage: React.FC = () => {
  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <SharingAnalyticsDashboard />
      </div>
    </main>
  );
};

export default AdminSharingAnalyticsPage;
