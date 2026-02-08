/**
 * Admin Sharing Analytics Page
 * Displays the social sharing analytics dashboard for staff+ users
 */

import React from 'react';
import SharingAnalyticsDashboard from '../components/admin/SharingAnalyticsDashboard';

const AdminSharingAnalyticsPage: React.FC = () => {
  return (
    <main className="min-h-screen bg-gradient-to-br from-earth-50 to-earth-100 dark:from-earth-900 dark:to-earth-800 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <SharingAnalyticsDashboard />
      </div>
    </main>
  );
};

export default AdminSharingAnalyticsPage;
