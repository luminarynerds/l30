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
  BookOpenCheck,
  ArrowRight,
  ShieldAlert,
  UserCog,
  UsersRound,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { onboardingApi } from '@/api/onboarding-api';
import toast from 'react-hot-toast';
import { OnboardingProgressCard } from '@/components/staff/OnboardingProgressCard';
import { StaffOnboardingDetailsModal } from '@/components/staff/StaffOnboardingDetailsModal';

export default function StaffOnboardingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState({
    status: 'in_progress',
    department: '',
    searchTerm: '',
  });

  const [selectedOnboarding, setSelectedOnboarding] = useState<any>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const roleDuties = [
    {
      role: 'Front Desk',
      owns: 'Check-ins, account updates, routine renewals, and first response questions.',
      notOwns: 'Policy exceptions, legal questions, or safety incidents that need supervisor review.',
      escalation: 'Escalate to Shift Lead after 10 minutes or when safety/policy risk appears.',
      authority: 'Can resolve routine account and circulation requests.',
      policyRef: 'Circulation Policy §2.1 and Patron Account Policy §1.4',
    },
    {
      role: 'Shift Lead',
      owns: 'Exceptions, disputes, incident triage, and same-day staffing changes.',
      notOwns: 'HR discipline actions or multi-branch policy changes.',
      escalation: 'Escalate to Manager on Duty for incidents, legal requests, or service shutdown decisions.',
      authority: 'Can approve one-time exceptions and direct floor assignments.',
      policyRef: 'Incident Response Policy §3 and Service Continuity Policy §2',
    },
    {
      role: 'Manager on Duty',
      owns: 'Final call on closures, critical incidents, and cross-team resource decisions.',
      notOwns: 'Board-only governance and budget reallocations.',
      escalation: 'Escalate to Director for legal/media incidents or unresolved safety threats.',
      authority: 'Has final operational decision authority for the shift.',
      policyRef: 'Emergency Operations Policy §1 and Governance Charter §4',
    },
  ];

  const crossTrainingCoverage = [
    { area: 'Circulation desk', primary: 'Front Desk Team', backup: 'Youth Services', status: 'Ready now' },
    { area: 'Incident documentation', primary: 'Shift Lead', backup: 'Manager on Duty', status: 'Ready now' },
    { area: 'Patron de-escalation', primary: 'All public service staff', backup: 'Security liaison', status: 'Quarterly drill due' },
  ];

  const whenInDoubtSteps = [
    'Pause and check: Is this clearly listed as your role in the duty guide?',
    'If no, stop and ask your Shift Lead before acting.',
    'If urgency or safety risk is present, escalate immediately to Manager on Duty.',
    'Log the handoff so the next staff member can cover the gap without rework.',
  ];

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
    navigate('/staff/admin/staff-onboarding/create');
  };

  const isLoading = summaryLoading || onboardingsLoading;

  if (!user) {
    return (
      <div className="container py-8">
        <Card className="border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/20">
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
            <p className="text-earth-600 dark:text-earth-300 mt-2">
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
                  <p className="text-sm font-medium text-earth-600 dark:text-earth-300">Total</p>
                  <p className="text-2xl font-bold mt-1">{summary.total_onboarding_count}</p>
                </div>
                <Users className="w-8 h-8 text-earth-500 dark:text-earth-300 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-earth-600 dark:text-earth-300">In Progress</p>
                  <p className="text-2xl font-bold mt-1 text-lsc-orange dark:text-lsc-orange-light">
                    {summary.in_progress_count}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-earth-400 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-earth-600 dark:text-earth-300">Completed</p>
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
                  <p className="text-sm font-medium text-earth-600 dark:text-earth-300">Pending</p>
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
                  <p className="text-sm font-medium text-earth-600 dark:text-earth-300">Overdue</p>
                  <p className="text-2xl font-bold mt-1 text-red-600">{summary.overdue_count}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-red-400 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="mb-8 border-l-4 border-l-blue-500">
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />
            Role Clarity Toolkit
          </CardTitle>
          <p className="text-sm text-earth-600 dark:text-earth-300">Know what you are supposed to do and who to call next.</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
            <Card className="border-dashed">
              <CardContent className="pt-6">
                <p className="text-sm font-semibold mb-2 flex items-center gap-2"><UserCog className="w-4 h-4 text-earth-600 dark:text-earth-300" />Decision authority</p>
                <p className="text-sm text-earth-600 dark:text-earth-300">Each role card shows what that role can decide without waiting for approval.</p>
              </CardContent>
            </Card>
            <Card className="border-dashed">
              <CardContent className="pt-6">
                <p className="text-sm font-semibold mb-2 flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-earth-600 dark:text-earth-300" />Escalation path</p>
                <p className="text-sm text-earth-600 dark:text-earth-300">Follow the listed chain when issues become risky, unclear, or time-sensitive.</p>
              </CardContent>
            </Card>
            <Card className="border-dashed">
              <CardContent className="pt-6">
                <p className="text-sm font-semibold mb-2 flex items-center gap-2"><UsersRound className="w-4 h-4 text-earth-600 dark:text-earth-300" />Cross-training visibility</p>
                <p className="text-sm text-earth-600 dark:text-earth-300">See who can cover each gap so service stays stable when someone is out.</p>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            {roleDuties.map((duty) => (
              <Card key={duty.role}>
                <CardContent className="pt-6 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold">{duty.role}</h3>
                    <Badge variant="secondary">Policy at point of need</Badge>
                  </div>
                  <p className="text-sm"><strong>This is your responsibility:</strong> {duty.owns}</p>
                  <p className="text-sm"><strong>This is not your responsibility:</strong> {duty.notOwns}</p>
                  <p className="text-sm"><strong>Escalation:</strong> {duty.escalation}</p>
                  <p className="text-sm"><strong>Decision authority:</strong> {duty.authority}</p>
                  <p className="text-xs text-earth-600 dark:text-earth-300">Reference: {duty.policyRef}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="mt-6 bg-earth-50 dark:bg-earth-900">
            <CardContent className="pt-6">
              <p className="text-sm font-semibold mb-3">When in doubt decision tree</p>
              <ol className="space-y-2">
                {whenInDoubtSteps.map((step, index) => (
                  <li key={step} className="text-sm flex items-start gap-2">
                    <Badge variant="outline">{index + 1}</Badge>
                    <span className="flex-1">{step}</span>
                    {index < whenInDoubtSteps.length - 1 && (
                      <ArrowRight className="w-4 h-4 text-earth-500 dark:text-earth-300 mt-0.5" />
                    )}
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>

          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="text-base">Manager backup and cross-training coverage</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left border-b">
                      <th className="py-2 pr-4">Coverage Area</th>
                      <th className="py-2 pr-4">Primary</th>
                      <th className="py-2 pr-4">Backup</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {crossTrainingCoverage.map((item) => (
                      <tr key={item.area} className="border-b last:border-b-0">
                        <td className="py-2 pr-4">{item.area}</td>
                        <td className="py-2 pr-4">{item.primary}</td>
                        <td className="py-2 pr-4">{item.backup}</td>
                        <td className="py-2"><Badge variant="outline">{item.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-earth-600 dark:text-earth-300 mt-3">Goal: cover each other&apos;s gaps without dropping service quality.</p>
            </CardContent>
          </Card>
        </CardContent>
      </Card>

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
                aria-label="Search by name or position"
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
                aria-label="Filter by department"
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
              <p className="text-earth-600 dark:text-earth-300 mb-4">No onboarding records found</p>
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
