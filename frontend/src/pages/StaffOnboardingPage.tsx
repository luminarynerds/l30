import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BarChart3,
  Plus,
  Users,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { onboardingApi } from '@/api/onboarding-api';
import { useToast } from '@/hooks/use-toast';
import { OnboardingProgressCard } from '@/components/staff/OnboardingProgressCard';
import { StaffOnboardingDetailsModal } from '@/components/staff/StaffOnboardingDetailsModal';

export default function StaffOnboardingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState({
    status: 'in_progress',
    department: '',
    searchTerm: '',
  });

  const [selectedOnboarding, setSelectedOnboarding] = useState<any>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  // Fetch onboarding progress summary
  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['onboarding-summary'],
    queryFn: () => onboardingApi.getProgressSummary(),
    enabled: !!user,
    retry: false,
  });

  // Fetch onboarding list with filters
  const { data: onboardings, isLoading: onboardingsLoading } = useQuery({
    queryKey: ['onboardings', filters],
    queryFn: () =>
      onboardingApi.listOnboardings({
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.department ? { department: filters.department } : {}),
        skip: 0,
        limit: 50,
      }),
    enabled: !!user,
    retry: false,
  });

  // Filter locally for search term
  const filteredOnboardings = onboardings?.filter((o: any) =>
    o.user_name?.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
    o.position?.toLowerCase().includes(filters.searchTerm.toLowerCase())
  );

  const handleViewDetails = (onboarding: any) => {
    setSelectedOnboarding(onboarding);
    setDetailsModalOpen(true);
  };

  const handleCreateNew = () => {
    navigate('/admin/staff-onboarding/create');
  };

  const isLoading = summaryLoading || onboardingsLoading;

  if (!user) {
    return (
      <div className="container py-8">
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="pt-6 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-orange-600" />
            <p>Please log in to view onboarding information.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-3xl font-bold">Staff Onboarding</h1>
            <p className="text-earth-600 mt-2">
              Manage and track the onboarding process for new staff members
            </p>
          </div>
          <Button onClick={handleCreateNew} className="gap-2">
            <Plus className="w-4 h-4" />
            Start New Onboarding
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && !summaryLoading && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-earth-600">Total</p>
                  <p className="text-2xl font-bold mt-1">{summary.total_onboarding_count}</p>
                </div>
                <Users className="w-8 h-8 text-earth-400 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-earth-600">In Progress</p>
                  <p className="text-2xl font-bold mt-1 text-blue-600">
                    {summary.in_progress_count}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-blue-400 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-earth-600">Completed</p>
                  <p className="text-2xl font-bold mt-1 text-green-600">
                    {summary.completed_count}
                  </p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-400 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-earth-600">Pending</p>
                  <p className="text-2xl font-bold mt-1 text-orange-600">
                    {summary.pending_count}
                  </p>
                </div>
                <AlertCircle className="w-8 h-8 text-orange-400 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-earth-600">Overdue</p>
                  <p className="text-2xl font-bold mt-1 text-red-600">{summary.overdue_count}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-red-400 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Search</label>
              <Input
                placeholder="Search by name or position..."
                value={filters.searchTerm}
                onChange={(e) =>
                  setFilters({ ...filters, searchTerm: e.target.value })
                }
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Status</label>
              <Select value={filters.status} onValueChange={(value) =>
                setFilters({ ...filters, status: value })
              }>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="on_hold">On Hold</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Department</label>
              <Input
                placeholder="Filter by department..."
                value={filters.department}
                onChange={(e) =>
                  setFilters({ ...filters, department: e.target.value })
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Onboarding List */}
      <div>
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-earth-900"></div>
          </div>
        ) : filteredOnboardings && filteredOnboardings.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredOnboardings.map((onboarding: any) => (
              <OnboardingProgressCard
                key={onboarding.id}
                onboarding={onboarding}
                onViewDetails={handleViewDetails}
              />
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="pt-12 text-center pb-12">
              <Users className="w-12 h-12 text-earth-300 mx-auto mb-4" />
              <p className="text-earth-500 mb-4">No onboarding records found</p>
              <Button onClick={handleCreateNew} variant="outline" className="gap-2">
                <Plus className="w-4 h-4" />
                Create First Onboarding
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Details Modal */}
      {selectedOnboarding && (
        <StaffOnboardingDetailsModal
          onboarding={selectedOnboarding}
          isOpen={detailsModalOpen}
          onClose={() => setDetailsModalOpen(false)}
        />
      )}
    </div>
  );
}
