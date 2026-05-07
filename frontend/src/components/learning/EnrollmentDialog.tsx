/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';
import { learningAPI } from '@/api/learning-api';
import { t } from '@/i18n'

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

  const handleEnroll = async () => {
    setLoading(true);
    try {
      await learningAPI.enrollCourse(courseId);
      toast.success(t('toast.learning.youAreNowEnrolledIn', { courseTitle: courseTitle }));
      onOpenChange(false);
      onSuccess?.();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('toast.learning.failedToEnrollInCourse'));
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
            <h3 className="font-serif font-semibold text-lg">{courseTitle}</h3>
            {courseDescription && (
              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-2">{courseDescription}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            {courseDifficulty && (
              <div>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Difficulty</p>
                <p className="font-medium capitalize">{courseDifficulty}</p>
              </div>
            )}
            {estimatedMinutes && (
              <div>
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Duration</p>
                <p className="font-medium">{estimatedMinutes} minutes</p>
              </div>
            )}
          </div>

          <div className="bg-earth-50 dark:bg-earth-800/20 p-3 rounded-lg text-sm">
            <p className="text-earth-900 dark:text-lsc-orange-light">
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
