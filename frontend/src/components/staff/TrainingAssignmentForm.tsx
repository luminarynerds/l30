import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { onboardingApi } from '@/api/onboarding-api';
import { Loader2, Plus, CheckCircle2, AlertCircle, BookOpen } from 'lucide-react';

interface TrainingModule {
  id: number
  title: string
  duration_minutes: number
  category?: string
}

interface TrainingAssignment {
  id: number
  training_module_id: number
  training_module?: TrainingModule
  due_date: string
  status: string
  score?: number
  passed?: boolean
  completed_at?: string
  verified_by_id?: number
  verified_at?: string
  notes?: string
}

interface AssignTrainingData {
  training_module_id: number
  due_date: string
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface TrainingAssignmentFormProps {
  onboardingId: number;
  assignments: TrainingAssignment[];
  onSuccess?: () => void;
}

export const TrainingAssignmentForm: React.FC<TrainingAssignmentFormProps> = ({
  onboardingId,
  assignments,
  onSuccess,
}) => {
  const { toast } = useToast();
  const [showNewForm, setShowNewForm] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [dueDate, setDueDate] = useState('');

  // Fetch available training modules
  const { data: modules = [] } = useQuery({
    queryKey: ['training-modules'],
    queryFn: () => onboardingApi.createTrainingModule({
      title: 'Sample',
      category: 'safety',
      duration_minutes: 60,
      delivery_type: 'online',
    }).then(() => []).catch(() => []),
    enabled: false,
  });

  const assignMutation = useMutation({
    mutationFn: (data: AssignTrainingData) =>
      onboardingApi.assignTrainingModule(onboardingId, data),
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Training module assigned',
      });
      setSelectedModuleId('');
      setDueDate('');
      setShowNewForm(false);
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to assign training',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedModuleId || !dueDate) {
      toast({
        title: 'Validation Error',
        description: 'Please select a module and due date',
        variant: 'destructive',
      });
      return;
    }

    assignMutation.mutate({
      training_module_id: parseInt(selectedModuleId),
      due_date: dueDate,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600';
      case 'in_progress':
        return 'text-blue-600';
      case 'overdue':
        return 'text-red-600';
      default:
        return 'text-orange-600';
    }
  };

  const getDaysRemaining = (dueDate: string) => {
    const due = new Date(dueDate);
    const today = new Date();
    const daysLeft = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysLeft;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="w-5 h-5" />
          Training Module Assignments
        </CardTitle>
        <Button
          onClick={() => setShowNewForm(!showNewForm)}
          size="sm"
          variant={showNewForm ? 'secondary' : 'outline'}
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          Assign Module
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* New Assignment Form */}
        {showNewForm && (
          <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded-lg bg-earth-50">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="module_select" className="font-semibold">
                  Training Module *
                </Label>
                <Select
                  value={selectedModuleId}
                  onValueChange={setSelectedModuleId}
                >
                  <SelectTrigger id="module_select">
                    <SelectValue placeholder="Select a module..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Safety Training (60 min)</SelectItem>
                    <SelectItem value="2">Library Systems Overview (90 min)</SelectItem>
                    <SelectItem value="3">Customer Service Excellence (45 min)</SelectItem>
                    <SelectItem value="4">Policies & Procedures (120 min)</SelectItem>
                    <SelectItem value="5">Technology Tools (75 min)</SelectItem>
                    <SelectItem value="6">Communication Skills (60 min)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="due_date" className="font-semibold">
                  Due Date *
                </Label>
                <input
                  id="due_date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-earth-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowNewForm(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={assignMutation.isPending}
                className="gap-2"
              >
                {assignMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                Assign Module
              </Button>
            </div>
          </form>
        )}

        {/* Assignments List */}
        <div className="space-y-3">
          {assignments && assignments.length > 0 ? (
            assignments.map((assignment) => {
              const daysLeft = getDaysRemaining(assignment.due_date);
              const isOverdue = daysLeft < 0 && assignment.status !== 'completed';

              return (
                <div
                  key={assignment.id}
                  className="p-4 border rounded-lg hover:bg-earth-50 transition"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold">
                          {assignment.training_module?.title || 'Training Module'}
                        </h3>
                        <Badge
                          variant="outline"
                          className={getStatusColor(assignment.status)}
                        >
                          {assignment.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-earth-600">
                        Duration: {assignment.training_module?.duration_minutes} minutes
                      </p>
                    </div>

                    {assignment.status === 'completed' ? (
                      <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0" />
                    ) : isOverdue ? (
                      <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
                    ) : (
                      <AlertCircle className="w-6 h-6 text-orange-600 flex-shrink-0" />
                    )}
                  </div>

                  <div className="space-y-2">
                    {assignment.status === 'completed' && assignment.score && (
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium">Score</span>
                          <span className="text-sm font-semibold">{assignment.score}/100</span>
                        </div>
                        <Progress value={assignment.score} className="h-2" />
                      </div>
                    )}

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-earth-600">
                        Due: {new Date(assignment.due_date).toLocaleDateString()}
                      </span>
                      {!assignment.completed_at && (
                        <span
                          className={`font-medium ${
                            isOverdue
                              ? 'text-red-600'
                              : daysLeft <= 7
                                ? 'text-orange-600'
                                : 'text-earth-600'
                          }`}
                        >
                          {isOverdue
                            ? `${Math.abs(daysLeft)} days overdue`
                            : `${daysLeft} days remaining`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-earth-500 text-center py-8">No training modules assigned yet</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
