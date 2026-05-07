/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { FileText, Video, HelpCircle, Code, Beaker } from 'lucide-react';
import { Lesson } from './training-types';

const lessonTypeConfig = {
  article: { icon: FileText, label: 'Article', color: 'text-lsc-orange dark:text-lsc-orange-light' },
  video: { icon: Video, label: 'Video', color: 'text-purple-600 dark:text-purple-400' },
  quiz: { icon: HelpCircle, label: 'Quiz', color: 'text-amber-600 dark:text-amber-400' },
  sandbox: { icon: Code, label: 'Sandbox', color: 'text-green-600 dark:text-green-400' },
  lab: { icon: Beaker, label: 'Lab', color: 'text-rose-700 dark:text-rose-400' },
};

export default function LessonTypeBadge({ type }: { type: Lesson['lesson_type'] }) {
  const config = lessonTypeConfig[type] || lessonTypeConfig.article;
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 ${config.color}`}>
      <Icon className="w-4 h-4" aria-hidden="true" />
      <span className="text-xs font-medium">{config.label}</span>
    </span>
  );
}
