import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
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
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { onboardingApi } from '@/api/onboarding-api';
import type { ChecklistCategory } from '@/services/staff-api';
import { Loader2, Plus, CheckCircle2, AlertCircle } from 'lucide-react';

interface ChecklistItem {
  id: number
  title: string
  category: string
  description?: string
  status: string
  assigned_to_id?: number
  notes?: string
  completed_at?: string
}

interface CreateChecklistData {
  title: string
  category: string
  description?: string
  assigned_to_id?: number
  notes?: string
}

interface UpdateChecklistData {
  itemId: number
  updates: {
    status?: string
    completed_at?: string
    notes?: string
    evidence_url?: string
  }
}

interface ApiError {
  response?: {
    data?: {
      detail?: string
    }
  }
  message?: string
}

interface PreArrivalChecklistFormProps {
  onboardingId: number;
  items: ChecklistItem[];
  onSuccess?: () => void;
  availableCategories?: ChecklistCategory[];
}

export const PreArrivalChecklistForm: React.FC<PreArrivalChecklistFormProps> = ({
  onboardingId,
  items,
  onSuccess,
  availableCategories = [],
}) => {
  const { toast } = useToast();
  const [showNewForm, setShowNewForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    category: availableCategories.length > 0 ? availableCategories[0].key : 'office',
    description: '',
    assigned_to_id: '',
    notes: '',
  });

  // Fallback to default categories if none provided
  const categories = availableCategories.length > 0
    ? availableCategories
    : [
        { key: 'office', label: 'Office' },
        { key: 'equipment', label: 'Equipment' },
        { key: 'accounts', label: 'Accounts' },
        { key: 'keys', label: 'Keys' },
        { key: 'paperwork', label: 'Paperwork' },
        { key: 'other', label: 'Other' },
      ];

  const createMutation = useMutation({
    mutationFn: (data: CreateChecklistData) =>
      onboardingApi.createChecklistItem(onboardingId, data),
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Checklist item created',
      });
      setFormData({
        title: '',
        category: availableCategories.length > 0 ? availableCategories[0].key : 'office',
        description: '',
        assigned_to_id: '',
        notes: '',
      });
      setShowNewForm(false);
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to create item',
        variant: 'destructive',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: UpdateChecklistData) =>
      onboardingApi.updateChecklistItem(onboardingId, data.itemId, data.updates),
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Checklist item updated',
      });
      onSuccess?.();
    },
    onError: (error: ApiError) => {
      toast({
        title: 'Error',
        description: error.response?.data?.detail || 'Failed to update item',
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.category) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in required fields',
        variant: 'destructive',
      });
      return;
    }

    createMutation.mutate({
      title: formData.title,
      category: formData.category,
      ...(formData.description ? { description: formData.description } : {}),
      assigned_to_id: formData.assigned_to_id ? parseInt(formData.assigned_to_id) : undefined,
      ...(formData.notes ? { notes: formData.notes } : {}),
    });
  };

  const handleCompleteItem = (itemId: number) => {
    updateMutation.mutate({
      itemId,
      updates: {
        status: 'completed',
        completed_at: new Date().toISOString(),
      },
    });
  };

  const getStatusIcon = (status: string) => {
    if (status === 'completed') {
      return <CheckCircle2 className="w-5 h-5 text-green-600" />;
    }
    return <AlertCircle className="w-5 h-5 text-orange-600" />;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Pre-Arrival Checklist</CardTitle>
        <Button
          onClick={() => setShowNewForm(!showNewForm)}
          size="sm"
          variant={showNewForm ? 'secondary' : 'outline'}
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Item
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* New Item Form */}
        {showNewForm && (
          <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded-lg bg-earth-50">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title" className="font-semibold">
                  Title *
                </Label>
                <Input
                  id="title"
                  placeholder="e.g., Set up workspace"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category" className="font-semibold">
                  Category *
                </Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) =>
                    setFormData({ ...formData, category: value })
                  }
                >
                  <SelectTrigger id="category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem
                        key={'key' in cat ? cat.key : cat}
                        value={'key' in cat ? cat.key : cat}
                      >
                        {'label' in cat ? cat.label : cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Additional details about this task..."
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="assigned_to_id">Assign To (Optional)</Label>
                <Input
                  id="assigned_to_id"
                  type="number"
                  placeholder="Staff member ID"
                  value={formData.assigned_to_id}
                  onChange={(e) =>
                    setFormData({ ...formData, assigned_to_id: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Input
                  id="notes"
                  placeholder="Additional notes..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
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
                disabled={createMutation.isPending}
                className="gap-2"
              >
                {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                Add Item
              </Button>
            </div>
          </form>
        )}

        {/* Checklist Items */}
        <div className="space-y-2">
          {items && items.length > 0 ? (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-4 p-3 border rounded-lg hover:bg-earth-50 transition"
              >
                <div className="flex-shrink-0">
                  {getStatusIcon(item.status)}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{item.title}</p>
                    <Badge variant="outline" className="text-xs">
                      {item.category}
                    </Badge>
                  </div>
                  {item.description && (
                    <p className="text-sm text-earth-600 mt-1">{item.description}</p>
                  )}
                </div>

                {item.status !== 'completed' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCompleteItem(item.id)}
                    disabled={updateMutation.isPending}
                    className="gap-2"
                  >
                    {updateMutation.isPending && (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    )}
                    Mark Done
                  </Button>
                )}
                {item.status === 'completed' && (
                  <Badge className="bg-green-100 text-green-800">Completed</Badge>
                )}
              </div>
            ))
          ) : (
            <p className="text-earth-500 text-center py-8">No checklist items yet</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
