import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import toast from 'react-hot-toast';
import { onboardingApi } from '@/api/onboarding-api';
import { CheckCircle2, Clock, AlertCircle, Server } from 'lucide-react'
import { useTranslation } from '@/i18n'

interface SystemAccess {
  id: number
  system_name: string
  access_type: string
  description?: string
  provisioning_instructions?: string
  deprovisioning_instructions?: string
}

interface SystemProvisioning {
  id: number
  system_access_id: number
  system_access?: SystemAccess
  status: string
  provisioned_at?: string
  provisioned_by_id?: number
  credentials_provided?: boolean
  credentials_provided_at?: string
  revoked_at?: string
  revoked_by_id?: number
  revocation_reason?: string
  notes?: string
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface SystemAccessRequestFormProps {
  onboardingId: number;
  provisioning: SystemProvisioning[];
  onSuccess?: () => void;
}

export const SystemAccessRequestForm: React.FC<SystemAccessRequestFormProps> = ({
  onboardingId,
  provisioning,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [_selectedSystem, setSelectedSystem] = useState<number | null>(null);

  // Fetch available systems
  const { data: systems = [] } = useQuery({
    queryKey: ['systems'],
    queryFn: () => onboardingApi.listSystems(),
    retry: false,
  });

  const requestMutation = useMutation({
    mutationFn: (systemId: number) =>
      onboardingApi.requestSystemAccess(onboardingId, systemId),
    onSuccess: () => {
      toast.success('System access requested');
      setShowRequestForm(false);
      setSelectedSystem(null);
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast.error(error.response?.data?.detail || 'Failed to request access');
    },
  });

  const handleRequestAccess = (systemId: number) => {
    requestMutation.mutate(systemId);
  };

  const getProvisioning = (systemId: number) => {
    return provisioning.find((p) => p.system_access_id === systemId);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'provisioned':
        return <CheckCircle2 className="w-5 h-5 text-green-600" />;
      case 'requested':
        return <Clock className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light" />;
      default:
        return <AlertCircle className="w-5 h-5 text-orange-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'provisioned':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300';
      case 'requested':
        return 'bg-earth-100 text-earth-800 dark:bg-earth-800/20 dark:text-lsc-orange-light';
      case 'pending_approval':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-300';
      default:
        return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100';
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Server className="w-5 h-5" />
          System Access Provisioning
        </CardTitle>
        <Button
          onClick={() => setShowRequestForm(!showRequestForm)}
          size="sm"
          variant={showRequestForm ? 'secondary' : 'outline'}
        >
          Request Access
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Request Form */}
        {showRequestForm && (
          <div className="p-4 border rounded-lg bg-earth-50 dark:bg-earth-900 space-y-3">
            <h3 className="font-semibold">{t('components.staff.systemAccessRequestForm.selectSystemToRequestAccess')}</h3>
            <div className="space-y-2">
              {systems.map((system: { id: number; name: string; description?: string }) => {
                const prov = getProvisioning(system.id);
                const isRequested = !!prov;

                return (
                  <button
                    key={system.id}
                    onClick={() => {
                      if (!isRequested) {
                        handleRequestAccess(system.id);
                      }
                    }}
                    disabled={isRequested || requestMutation.isPending}
                    className={`w-full text-left p-3 border rounded-lg transition ${
                      isRequested
                        ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 cursor-not-allowed opacity-50'
                        : 'hover:bg-white dark:bg-earth-800 dark:hover:bg-earth-800 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{system.system_name}</p>
                        <p className="text-xs text-earth-600 dark:text-earth-300 mt-1">
                          {system.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="mb-1">
                          {system.access_type}
                        </Badge>
                        {isRequested && (
                          <CheckCircle2 className="w-5 h-5 text-green-600 mx-auto mt-1" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <Button
              variant="outline"
              onClick={() => setShowRequestForm(false)}
              className="w-full"
            >
              Close
            </Button>
          </div>
        )}

        {/* Provisioning List */}
        <div className="space-y-3">
          {provisioning && provisioning.length > 0 ? (
            provisioning.map((prov) => (
              <div
                key={prov.id}
                className={`p-4 border rounded-lg transition ${
                  prov.status === 'provisioned'
                    ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                    : 'hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">
                        {prov.system_access?.system_name}
                      </h3>
                      <Badge className={getStatusColor(prov.status)}>
                        {prov.status}
                      </Badge>
                    </div>
                    {prov.system_access?.description && (
                      <p className="text-sm text-earth-600 dark:text-earth-300">
                        {prov.system_access.description}
                      </p>
                    )}
                  </div>
                  <div className="flex-shrink-0">
                    {getStatusIcon(prov.status)}
                  </div>
                </div>

                <div className="text-xs text-earth-600 dark:text-earth-300 space-y-1">
                  <p>Type: {prov.system_access?.access_type}</p>
                  {prov.provisioned_at && (
                    <p>
                      Provisioned:{' '}
                      {new Date(prov.provisioned_at).toLocaleDateString()}
                    </p>
                  )}
                  {prov.credentials_provided && (
                    <p className="text-green-600 font-medium">
                      ✓ Credentials provided
                    </p>
                  )}
                </div>

                {prov.system_access?.provisioning_instructions && (
                  <details className="mt-3">
                    <summary className="text-sm font-medium cursor-pointer text-lsc-orange dark:text-lsc-orange-light hover:text-lsc-orange dark:text-lsc-orange-light">
                      View Setup Instructions
                    </summary>
                    <div className="mt-2 p-3 bg-earth-50 dark:bg-earth-900 rounded text-xs text-earth-700 dark:text-earth-200 whitespace-pre-wrap">
                      {prov.system_access.provisioning_instructions}
                    </div>
                  </details>
                )}
              </div>
            ))
          ) : (
            <p className="text-earth-600 dark:text-earth-300 text-center py-8">
              No system access requested yet
            </p>
          )}
        </div>

        {systems.length > 0 && provisioning.length === systems.length && (
          <div className="mt-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              <p className="text-sm font-medium text-green-800 dark:text-green-300">
                All systems have been provisioned!
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
