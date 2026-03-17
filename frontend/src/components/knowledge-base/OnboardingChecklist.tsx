import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Clock, AlertCircle } from 'lucide-react';
import api from '../../api/api';
import { useAuth } from '../../contexts/AuthContext';
import { useTranslation } from '@/i18n'

interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  due_days: number;
  completed: boolean;
  completed_at: string | null;
}

interface Checklist {
  id: number;
  user_id: number;
  title: string;
  description: string;
  checklist_items: ChecklistItem[];
  is_completed: boolean;
  start_date: string;
  completed_date: string | null;
  created_at: string;
  updated_at: string;
}

export default function OnboardingChecklist() {
  const { t } = useTranslation()
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id;

  const { data: checklists, isLoading } = useQuery({
    queryKey: ['onboarding-checklists', userId],
    queryFn: async () => {
      if (!userId) return [];
      const response = await api.get(`/staff-knowledge/onboarding-checklists/user/${userId}`);
      return response.data as Checklist[];
    },
    enabled: !!userId,
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { checklist_id: number; items: ChecklistItem[] }) => {
      await api.put(`/staff-knowledge/onboarding-checklists/${data.checklist_id}`, {
        checklist_items: data.items,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['onboarding-checklists', userId] });
    },
  });

  const toggleItem = (checklist: Checklist, itemId: string) => {
    const newItems = checklist.checklist_items.map(item =>
      item.id === itemId
        ? {
            ...item,
            completed: !item.completed,
            completed_at: !item.completed ? new Date().toISOString() : null,
          }
        : item
    );
    updateMutation.mutate({ checklist_id: checklist.id, items: newItems });
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-brand-accent"></div>
      </div>
    );
  }

  if (!checklists || checklists.length === 0) {
    return (
      <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 rounded-lg border border-earth-200 dark:border-earth-700">
        <p className="text-earth-600 dark:text-earth-300">{t('components.knowledgeBase.onboardingChecklist.noOnboardingChecklistsAssignedYet')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {checklists.map(checklist => {
        const completedItems = checklist.checklist_items.filter(item => item.completed).length;
        const totalItems = checklist.checklist_items.length;
        const progressPercent = (completedItems / totalItems) * 100;
        const daysElapsed = Math.floor(
          (Date.now() - new Date(checklist.start_date).getTime()) / (1000 * 60 * 60 * 24)
        );

        return (
          <div
            key={checklist.id}
            className="bg-white dark:bg-earth-800 border border-earth-200 dark:border-earth-700 rounded-lg p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-xl font-semibold text-earth-900 dark:text-earth-50 mb-1">
                  {checklist.title}
                </h3>
                {checklist.description && (
                  <p className="text-earth-600 dark:text-earth-300 text-sm">{checklist.description}</p>
                )}
              </div>
              {checklist.is_completed && (
                <div className="bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-700 rounded-full p-3">
                  <Check className="w-6 h-6 text-green-600" />
                </div>
              )}
            </div>

            {/* Progress Bar */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-earth-700 dark:text-earth-200">
                  Progress: {completedItems}/{totalItems}
                </span>
                <span className="text-sm text-earth-600 dark:text-earth-300">
                  {Math.round(progressPercent)}%
                </span>
              </div>
              <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${
                    progressPercent === 100 ? 'bg-green-600' : 'bg-brand-accent'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
            </div>

            {/* Checklist Items */}
            <div className="space-y-3">
              {checklist.checklist_items.map(item => {
                const itemDueDate = new Date(checklist.start_date);
                itemDueDate.setDate(itemDueDate.getDate() + item.due_days);
                const isOverdue =
                  !item.completed && new Date() > itemDueDate;

                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border ${
                      item.completed
                        ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                        : isOverdue
                          ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                          : 'bg-earth-50 dark:bg-earth-900 border-earth-200 dark:border-earth-700'
                    }`}
                  >
                    <button
                      onClick={() => toggleItem(checklist, item.id)}
                      className={`mt-1 flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition ${
                        item.completed
                          ? 'bg-green-600 border-green-600'
                          : isOverdue
                            ? 'border-red-400 hover:border-red-600'
                            : 'border-earth-300 dark:border-earth-500 hover:border-brand-accent/50'
                      }`}
                    >
                      {item.completed && (
                        <Check className="w-3 h-3 text-white" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`font-medium ${
                          item.completed
                            ? 'text-earth-600 dark:text-earth-300 line-through'
                            : 'text-earth-900 dark:text-earth-50'
                        }`}
                      >
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="text-sm text-earth-600 dark:text-earth-300 mt-1">
                          {item.description}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-2 text-xs text-earth-600 dark:text-earth-300">
                        <Clock className="w-3 h-3" />
                        Due in {item.due_days} days
                        {item.completed && (
                          <span className="ml-2 text-green-700 dark:text-green-300 font-medium">
                            Completed
                          </span>
                        )}
                        {isOverdue && (
                          <span className="ml-2 text-red-700 dark:text-red-300 font-medium flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            Overdue
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
