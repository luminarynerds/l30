/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Admin Sharing Analytics Page
 * Displays the social sharing analytics dashboard for staff+ users
 */

import React from 'react';
import { AdminShell } from '../components/shells/AdminShell';
import SharingAnalyticsDashboard from '../components/admin/SharingAnalyticsDashboard';

const AdminSharingAnalyticsPage: React.FC = () => {
  return (
    <AdminShell title="Sharing Analytics">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SharingAnalyticsDashboard />
      </div>
    </AdminShell>
  );
};

export default AdminSharingAnalyticsPage;
