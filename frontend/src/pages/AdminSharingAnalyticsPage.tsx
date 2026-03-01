/**
 * Admin Sharing Analytics Page
 * Displays the social sharing analytics dashboard for staff+ users
 */

import React from 'react';
import { AdminLayout } from '../components/admin/AdminLayout';
import SharingAnalyticsDashboard from '../components/admin/SharingAnalyticsDashboard';

const AdminSharingAnalyticsPage: React.FC = () => {
  return (
    <AdminLayout title="Sharing Analytics">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SharingAnalyticsDashboard />
      </div>
    </AdminLayout>
  );
};

export default AdminSharingAnalyticsPage;
