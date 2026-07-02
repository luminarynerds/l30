/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { t } from '@/i18n';
import { AdminShell } from '../components/shells';
import LessonEditorPanel from '../components/LessonEditorPanel';

export default function AdminLessonEditorPage() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  // W2-A: when the admin arrived via the course edit page, hop back to that
  // exact course-id on close/save. Falls back to the URL :courseId param on
  // deep-link / refresh.
  const returnToCourseId =
    (location.state as { returnToCourseId?: string } | null)?.returnToCourseId ?? courseId;

  const handleClose = () => navigate(`/staff/admin/courses/${returnToCourseId}/edit`);

  const handleSaved = (_savedLessonId: number) => {
    navigate(`/staff/admin/courses/${returnToCourseId}/edit`);
  };

  if (!lessonId || lessonId === 'new') {
    return (
      <AdminShell title="Create Lesson" maxWidth="max-w-4xl">
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          Please create the lesson from the course edit page.
        </p>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Edit Lesson"
      icon={
        <button
          onClick={handleClose}
          aria-label={t('aria.adminLessonEditor.backToCourse', 'Back to course')}
          className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-lsc-dark dark:text-lsc-cream" />
        </button>
      }
      maxWidth="max-w-4xl"
    >
      <LessonEditorPanel
        lessonId={Number(lessonId)}
        onClose={handleClose}
        onSaved={handleSaved}
      />
    </AdminShell>
  );
}
