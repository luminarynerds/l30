import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { onboardingApi } from '@/api/onboarding-api';
import { Loader2 } from 'lucide-react';

interface CreateOnboardingData {
  user_id: number
  position: string
  department: string
  start_date: string
  expected_completion_date: string
  manager_id?: number
  buddy_mentor_id?: number
  probation_end_date?: string
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface CreateOnboardingFormProps {
  onSuccess?: () => void;
}

export const CreateOnboardingForm: React.FC<CreateOnboardingFormProps> = ({ onSuccess }) => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    user_id: '',
    position: '',
    department: '',
    start_date: '',
    expected_completion_date: '',
    manager_id: '',
    buddy_mentor_id: '',
    probation_end_date: '',
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateOnboardingData) => onboardingApi.createOnboarding(data),
    onSuccess: (data) => {
      toast({
        title: 'Success',
        description: 'Onboarding created successfully',
      });
      onSuccess?.();
      navigate(`/staff-onboarding/${data.id}`);
    },
    onError: (error: ApiError) => {
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to create onboarding',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.user_id || !formData.position || !formData.department || !formData.start_date || !formData.expected_completion_date) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    createMutation.mutate({
      user_id: parseInt(formData.user_id),
      position: formData.position,
      department: formData.department,
      start_date: formData.start_date,
      expected_completion_date: formData.expected_completion_date,
      manager_id: formData.manager_id ? parseInt(formData.manager_id) : undefined,
      buddy_mentor_id: formData.buddy_mentor_id ? parseInt(formData.buddy_mentor_id) : undefined,
      ...(formData.probation_end_date ? { probation_end_date: formData.probation_end_date } : {}),
    });
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Start New Onboarding</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Row 1: User ID and Position */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="user_id" className="font-semibold">
                Staff Member ID *
              </Label>
              <Input
                id="user_id"
                type="number"
                placeholder="Enter staff member ID"
                value={formData.user_id}
                onChange={(e) => handleChange('user_id', e.target.value)}
                required
              />
              <p className="text-xs text-earth-500">The unique ID of the staff member</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="position" className="font-semibold">
                Position *
              </Label>
              <Input
                id="position"
                placeholder="e.g., Librarian, Reference Assistant"
                value={formData.position}
                onChange={(e) => handleChange('position', e.target.value)}
                required
              />
            </div>
          </div>

          {/* Row 2: Department and Manager */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="department" className="font-semibold">
                Department *
              </Label>
              <Input
                id="department"
                placeholder="e.g., Circulation, Reference"
                value={formData.department}
                onChange={(e) => handleChange('department', e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="manager_id">Manager ID (Optional)</Label>
              <Input
                id="manager_id"
                type="number"
                placeholder="Staff member's direct manager ID"
                value={formData.manager_id}
                onChange={(e) => handleChange('manager_id', e.target.value)}
              />
            </div>
          </div>

          {/* Row 3: Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date" className="font-semibold">
                Start Date *
              </Label>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => handleChange('start_date', e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expected_completion_date" className="font-semibold">
                Expected Completion Date *
              </Label>
              <Input
                id="expected_completion_date"
                type="date"
                value={formData.expected_completion_date}
                onChange={(e) => handleChange('expected_completion_date', e.target.value)}
                required
              />
              <p className="text-xs text-earth-500">Typically 30-90 days after start date</p>
            </div>
          </div>

          {/* Row 4: Buddy Mentor and Probation End */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="buddy_mentor_id">Buddy/Mentor (Optional)</Label>
              <Input
                id="buddy_mentor_id"
                type="number"
                placeholder="ID of assigned mentor"
                value={formData.buddy_mentor_id}
                onChange={(e) => handleChange('buddy_mentor_id', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="probation_end_date">Probation End Date (Optional)</Label>
              <Input
                id="probation_end_date"
                type="date"
                value={formData.probation_end_date}
                onChange={(e) => handleChange('probation_end_date', e.target.value)}
              />
              <p className="text-xs text-earth-500">Default: 90 days from start date</p>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex justify-end gap-3 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/staff-onboarding')}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="gap-2"
            >
              {createMutation.isPending && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
              Create Onboarding
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
