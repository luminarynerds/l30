/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import toast from 'react-hot-toast';
import { onboardingApi } from '@/api/onboarding-api';
import { Loader2, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { t } from '@/i18n'
import { parseDate } from '@/utils/format-utils';

interface PolicyAcknowledgment {
  id: number
  policy_id: number
  acknowledged_at: string
  acknowledged_by_id: number
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface PolicyAcknowledgmentFormProps {
  onboardingId: number;
  acknowledgedPolicies: PolicyAcknowledgment[];
  onSuccess?: () => void;
}

export const PolicyAcknowledgmentForm: React.FC<PolicyAcknowledgmentFormProps> = ({
  onboardingId,
  acknowledgedPolicies,
  onSuccess,
}) => {
  const [expandedPolicyId, setExpandedPolicyId] = useState<number | null>(null);
  const [checkedPolicies, setCheckedPolicies] = useState<Set<number>>(
    new Set(acknowledgedPolicies.map((p) => p.policy_id))
  );

  // Fetch available policies
  const { data: policies = [] } = useQuery({
    queryKey: ['policies'],
    queryFn: () => onboardingApi.listPolicies(),
    retry: false,
  });

  const acknowledgeMutation = useMutation({
    mutationFn: (policyId: number) =>
      onboardingApi.acknowledgePolicy(onboardingId, policyId),
    onSuccess: (_data) => {
      toast.success(t('toast.staff.policyAcknowledgedSuccessfully'));
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.detail || t('toast.staff.failedToAcknowledgePolicy'));
    },
  });

  const handleAcknowledge = (policyId: number) => {
    if (checkedPolicies.has(policyId)) {
      // Already acknowledged
      return;
    }

    acknowledgeMutation.mutate(policyId);
    setCheckedPolicies((prev) => new Set([...prev, policyId]));
  };

  const mandatoryPolicies = policies.filter((p: { is_mandatory?: boolean }) => p.is_mandatory);
  const acknowledgedCount = checkedPolicies.size;
  const mandatoryCount = mandatoryPolicies.length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Policy Acknowledgments
        </CardTitle>
        {mandatoryPolicies.length > 0 && (
          <div className="mt-2">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Completion</span>
              <span className="font-semibold">
                {acknowledgedCount}/{mandatoryCount}
              </span>
            </div>
            <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-2">
              <div
                className="bg-lsc-rose h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${mandatoryCount > 0 ? (acknowledgedCount / mandatoryCount) * 100 : 0}%`,
                }}
              ></div>
            </div>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {policies && policies.length > 0 ? (
          <div className="space-y-3">
            {policies.map((policy: { id: number; title: string; description?: string; is_mandatory?: boolean; document_url?: string; version?: string; effective_date?: string; content?: string }) => {
              const isAcknowledged = checkedPolicies.has(policy.id);
              const isMandatory = policy.is_mandatory;

              return (
                <div
                  key={policy.id}
                  className={`border rounded-lg transition ${
                    isAcknowledged
                      ? 'bg-status-success-50 dark:bg-status-success-900/20 border-status-success-200 dark:border-status-success-800'
                      : 'hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800'
                  }`}
                >
                  <div className="p-4">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 mt-1">
                        {isAcknowledged ? (
                          <CheckCircle2 className="w-6 h-6 text-status-success-600" />
                        ) : (
                          <AlertCircle className="w-6 h-6 text-status-warning-600" />
                        )}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-serif font-semibold">{policy.title}</h3>
                          {isMandatory && (
                            <Badge className="bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-800 dark:text-status-danger-300">Mandatory</Badge>
                          )}
                          {isAcknowledged && (
                            <Badge className="bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-300">
                              Acknowledged
                            </Badge>
                          )}
                        </div>

                        {policy.description && (
                          <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                            {policy.description}
                          </p>
                        )}

                        <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                          v{policy.version} • Effective:{' '}
                          {parseDate(policy.effective_date)?.toLocaleDateString() ?? '-'}
                        </p>
                      </div>

                      <div className="flex-shrink-0">
                        {isAcknowledged ? (
                          <Badge className="bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-300">✓</Badge>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleAcknowledge(policy.id)}
                            disabled={acknowledgeMutation.isPending}
                            className="gap-2"
                          >
                            {acknowledgeMutation.isPending && (
                              <Loader2 className="w-3 h-3 motion-safe:animate-spin" />
                            )}
                            Acknowledge
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Expandable Content */}
                    {expandedPolicyId === policy.id && (
                      <div className="mt-4 pt-4 border-t">
                        <div className="bg-earth-50 dark:bg-earth-900 p-3 rounded text-sm text-lsc-dark/70 dark:text-lsc-cream/70 max-h-64 overflow-y-auto whitespace-pre-wrap">
                          {policy.content}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setExpandedPolicyId(null)}
                          className="mt-3"
                        >
                          Hide Content
                        </Button>
                      </div>
                    )}

                    {expandedPolicyId !== policy.id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setExpandedPolicyId(policy.id)}
                        className="mt-3"
                      >
                        View Full Policy
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-center py-8">No policies available</p>
        )}

        {mandatoryCount > 0 && acknowledgedCount === mandatoryCount && (
          <div className="mt-6 p-4 bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-status-success-600" />
              <p className="text-sm font-medium text-status-success-800 dark:text-status-success-300">
                All mandatory policies have been acknowledged!
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
