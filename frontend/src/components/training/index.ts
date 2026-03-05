// Training Components - Little Schitt Creek Library

// Skills
export { SkillsList } from './SkillsList';
export { SkillCreate } from './SkillCreate';
export { SkillEdit } from './SkillEdit';
export { SkillAssessment } from './SkillAssessment';
export { SkillUserProgress } from './SkillUserProgress';

// Learning Dashboard
export { ContinueLearningCard } from './ContinueLearningCard';
export { UserStatsCard } from './UserStatsCard';

// Quick Wins - Micro Lessons & Alerts
export { MicroLessonCard, MicroLessonList } from './MicroLessonCard';
export type { MicroLesson } from './MicroLessonCard';
export { WhatsNewBanner, useWhatsNewAnnouncements } from './WhatsNewBanner';
export type { TrainingAnnouncement, AnnouncementType } from './WhatsNewBanner';

// Lesson Experience
export { FormatPicker } from './FormatPicker';
export type { ContentFormat } from './FormatPicker';
export { LessonViewer } from './LessonViewer';
export { QuizPlayer } from './QuizPlayer';

// Course Thumbnails
export { default as CourseThumbnail } from './CourseThumbnail';

// External Resources
export { default as ExternalResourceCard } from './ExternalResourceCard';
export { default as ExternalResourcesSection } from './ExternalResourcesSection';

// Neurodivergent Features
export {
  GentleProgress,
  FocusMode,
  TextToSpeech,
  MicroTasks,
  PomodoroTimer,
} from './neurodivergent';

// API
export { skillsApi, learningApi } from './api';

// Types
export type {
  Skill,
  SkillCreatePayload,
  SkillUpdatePayload,
  UserSkillProgress,
  SkillAssessmentQuestion,
  ProficiencyLevel,
} from './types';

export type {
  Course,
  Module,
  Lesson,
  CourseProgress,
  UserStats,
} from './api';
