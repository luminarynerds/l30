/**
 * Admin Sharing Analytics Page
 * Displays the social sharing analytics dashboard for staff+ users
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { StaffSidebar } from './StaffDashboardPage';
import { Loader2 } from 'lucide-react';
import SharingAnalyticsDashboard from '../components/admin/SharingAnalyticsDashboard';
import toast from 'react-hot-toast';

const AdminSharingAnalyticsPage: React.FC = () => {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (!authLoading && (!user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role))) {
      toast.error('Admin access required');
      navigate('/account');
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange" />
      </div>
    );
  }

  if (!user || !['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
    return <></>;
  }

  return (
    <div className="min-h-screen">
      <div className="flex flex-col lg:flex-row gap-6">
        <StaffSidebar activeTab="sharing-analytics" />

        <section className="flex-1 min-w-0">
          <SharingAnalyticsDashboard />
        </section>
      </div>
    </div>
  );
};

export default AdminSharingAnalyticsPage;
