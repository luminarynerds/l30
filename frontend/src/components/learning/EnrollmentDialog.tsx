import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { learningApi } from '@/api/learning-api';

interface EnrollmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: number;
  courseTitle: string;
  courseDescription?: string;
  courseDifficulty?: string;
  estimatedMinutes?: number;
  onSuccess?: () => void;
}

export const EnrollmentDialog: React.FC<EnrollmentDialogProps> = ({
  open,
  onOpenChange,
  courseId,
  courseTitle,
  courseDescription,
  courseDifficulty,
  estimatedMinutes,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleEnroll = async () => {
    setLoading(true);
    try {
      await learningApi.enrollInCourse(courseId);
      toast({
        title: 'Enrolled Successfully',
        description: `You are now enrolled in ${courseTitle}`,
        variant: 'default',
      });
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      toast({
        title: 'Enrollment Failed',
        description: error.response?.data?.detail || 'Failed to enroll in course',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Enroll in Course</DialogTitle>
          <DialogDescription>
            Confirm enrollment in this course to begin learning
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <h3 className="font-semibold text-lg">{courseTitle}</h3>
            {courseDescription && (
              <p className="text-sm text-gray-600 mt-2">{courseDescription}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            {courseDifficulty && (
              <div>
                <p className="text-gray-600">Difficulty</p>
                <p className="font-medium capitalize">{courseDifficulty}</p>
              </div>
            )}
            {estimatedMinutes && (
              <div>
                <p className="text-gray-600">Duration</p>
                <p className="font-medium">{estimatedMinutes} minutes</p>
              </div>
            )}
          </div>

          <div className="bg-blue-50 p-3 rounded-lg text-sm">
            <p className="text-blue-900">
              By enrolling, you gain access to all course materials and can track your progress.
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleEnroll}
              disabled={loading}
              className="flex-1"
            >
              {loading ? 'Enrolling...' : 'Enroll Now'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
