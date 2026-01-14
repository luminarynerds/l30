import { pgTable, uuid, text, timestamp, boolean, integer, jsonb, pgEnum, unique, date } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Enums
export const difficultyEnum = pgEnum("difficulty", ["beginner", "intermediate", "advanced"]);
export const lessonTypeEnum = pgEnum("lesson_type", [
  "video",      // Watch - video content (YouTube, Vimeo, Cloudflare Stream)
  "article",    // Read - text/markdown content
  "audio",      // Listen - podcast, audiobook, narration
  "tutorial",   // Do - interactive step-by-step tutorials
  "quiz",       // Assess - knowledge checks
  "interactive", // Practice - simulations, sandboxes, hands-on exercises
  "external",   // External links to resources
]);
export const enrollmentStatusEnum = pgEnum("enrollment_status", ["active", "completed", "dropped"]);
export const themeEnum = pgEnum("theme", ["light", "dark", "system"]);
export const fontSizeEnum = pgEnum("font_size", ["small", "medium", "large"]);
export const lessonVariantTypeEnum = pgEnum("lesson_variant_type", [
  "summary",
  "audio",
  "visual",
  "interactive",
  "reflection",
  "script",
]);
export const focusModeEnum = pgEnum("focus_mode", ["default", "quick_scan", "deep_dive"]);
export const backgroundSoundEnum = pgEnum("background_sound", ["off", "brown_noise", "library", "rain"]);

// Users (synced from Supabase Auth)
export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  avatarUrl: text("avatar_url"),
  role: text("role").default("learner"), // learner, instructor, admin
  createdAt: timestamp("created_at").defaultNow(),
});

// Courses
export const courses = pgTable("courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  category: text("category").notNull(),
  difficulty: difficultyEnum("difficulty").default("beginner"),
  durationMinutes: integer("duration_minutes").default(0),
  isPublished: boolean("is_published").default(false),
  isFeatured: boolean("is_featured").default(false),
  tags: text("tags").array().default([]),
  createdById: uuid("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Modules (sections within a course)
export const modules = pgTable("modules", {
  id: uuid("id").primaryKey().defaultRandom(),
  courseId: uuid("course_id").references(() => courses.id, { onDelete: "cascade" }).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  order: integer("order").default(0),
});

// Lessons
export const lessons = pgTable("lessons", {
  id: uuid("id").primaryKey().defaultRandom(),
  moduleId: uuid("module_id").references(() => modules.id, { onDelete: "cascade" }).notNull(),
  title: text("title").notNull(),
  type: lessonTypeEnum("type").default("article"),
  summary: text("summary"),
  content: text("content"), // markdown for articles/read content
  videoUrl: text("video_url"), // YouTube, Vimeo, Cloudflare Stream URL
  audioUrl: text("audio_url"), // podcast/audio file URL
  audioNarrationUrl: text("audio_narration_url"), // optional narration that differs from standalone audio lesson
  externalUrl: text("external_url"), // external resource links
  thumbnailUrl: text("thumbnail_url"), // lesson thumbnail
  visualAidUrl: text("visual_aid_url"), // diagrams or visual map asset
  transcript: text("transcript"), // accessibility: video/audio transcripts
  tutorialSteps: jsonb("tutorial_steps"), // [{step, instruction, hint, validation}]
  interactiveConfig: jsonb("interactive_config"), // sandbox settings, simulation params
  quizConfig: jsonb("quiz_config"), // quiz questions and settings
  sensoryNotes: text("sensory_notes"), // cues about sensory load, quiet mode tips
  durationMinutes: integer("duration_minutes").default(0),
  estimatedReadTime: integer("estimated_read_time"), // minutes for articles
  order: integer("order").default(0),
  isFreePreview: boolean("is_free_preview").default(false),
  preferredBreakInterval: integer("preferred_break_interval"), // suggested minutes between rest prompts
});

// Lesson Resources (supplementary materials)
export const lessonResourceTypeEnum = pgEnum("lesson_resource_type", [
  "pdf",        // downloadable PDFs
  "document",   // Word, Google Docs
  "spreadsheet", // Excel, Google Sheets
  "presentation", // PowerPoint, Google Slides
  "image",      // diagrams, infographics
  "code",       // code samples, GitHub gists
  "link",       // external article/resource
  "download",   // generic downloadable file
  "focus-tool", // timers, breathing exercises
  "checklist",  // step-by-step checklists
  "script",     // patron interaction scripts
  "reflection", // journaling prompts
]);

export const lessonResources = pgTable("lesson_resources", {
  id: uuid("id").primaryKey().defaultRandom(),
  lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "cascade" }).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  type: lessonResourceTypeEnum("type").notNull(),
  url: text("url").notNull(),
  fileSize: integer("file_size"), // bytes
  order: integer("order").default(0),
  isRequired: boolean("is_required").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const lessonVariants = pgTable("lesson_variants", {
  id: uuid("id").primaryKey().defaultRandom(),
  lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "cascade" }).notNull(),
  type: lessonVariantTypeEnum("type").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  content: text("content"),
  payload: jsonb("payload"),
  order: integer("order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Enrollments
export const enrollments = pgTable("enrollments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  courseId: uuid("course_id").references(() => courses.id, { onDelete: "cascade" }).notNull(),
  status: enrollmentStatusEnum("status").default("active"),
  progress: integer("progress").default(0), // percentage
  enrolledAt: timestamp("enrolled_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  isRequired: boolean("is_required").default(false), // assigned by admin
  dueDate: timestamp("due_date"), // for compliance training
  assignedBy: uuid("assigned_by").references(() => users.id), // who assigned this
  reminderSent: boolean("reminder_sent").default(false),
});

// Lesson Progress
export const lessonProgress = pgTable("lesson_progress", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "cascade" }).notNull(),
  completed: boolean("completed").default(false),
  completedAt: timestamp("completed_at"),
});

// Quiz Attempts (tracks quiz submissions and scores)
export const quizAttempts = pgTable("quiz_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  lessonId: uuid("lesson_id").references(() => lessons.id, { onDelete: "cascade" }).notNull(),
  score: integer("score").notNull(), // percentage 0-100
  passed: boolean("passed").notNull(),
  answers: jsonb("answers").notNull(), // {questionId: selectedAnswerIndex}
  totalQuestions: integer("total_questions").notNull(),
  correctAnswers: integer("correct_answers").notNull(),
  attemptNumber: integer("attempt_number").default(1),
  completedAt: timestamp("completed_at").defaultNow(),
});

// Certificates
export const certificates = pgTable("certificates", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  courseId: uuid("course_id").references(() => courses.id, { onDelete: "cascade" }).notNull(),
  issuedAt: timestamp("issued_at").defaultNow(),
  pdfUrl: text("pdf_url"),
  verificationCode: text("verification_code").unique(),
});

// Favorites
export const favorites = pgTable("favorites", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  courseId: uuid("course_id").references(() => courses.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// User Preferences
export const userPreferences = pgTable("user_preferences", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull().unique(),
  theme: themeEnum("theme").default("system"),
  fontSize: fontSizeEnum("font_size").default("medium"),
  reducedMotion: boolean("reduced_motion").default(false),
  highContrast: boolean("high_contrast").default(false),
  hideStreak: boolean("hide_streak").default(false),
  focusMode: focusModeEnum("focus_mode").default("default"),
  dyslexiaFont: boolean("dyslexia_font").default(false),
  backgroundSound: backgroundSoundEnum("background_sound").default("off"),
  sessionTimerMinutes: integer("session_timer_minutes").default(25),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const coursesRelations = relations(courses, ({ one, many }) => ({
  createdBy: one(users, { fields: [courses.createdById], references: [users.id] }),
  modules: many(modules),
  enrollments: many(enrollments),
  favorites: many(favorites),
  learningPathCourses: many(learningPathCourses),
}));

export const modulesRelations = relations(modules, ({ one, many }) => ({
  course: one(courses, { fields: [modules.courseId], references: [courses.id] }),
  lessons: many(lessons),
}));

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  module: one(modules, { fields: [lessons.moduleId], references: [modules.id] }),
  resources: many(lessonResources),
  variants: many(lessonVariants),
}));

export const lessonResourcesRelations = relations(lessonResources, ({ one }) => ({
  lesson: one(lessons, { fields: [lessonResources.lessonId], references: [lessons.id] }),
}));

export const lessonVariantsRelations = relations(lessonVariants, ({ one }) => ({
  lesson: one(lessons, { fields: [lessonVariants.lessonId], references: [lessons.id] }),
}));

export const enrollmentsRelations = relations(enrollments, ({ one }) => ({
  user: one(users, { fields: [enrollments.userId], references: [users.id] }),
  course: one(courses, { fields: [enrollments.courseId], references: [courses.id] }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, { fields: [favorites.userId], references: [users.id] }),
  course: one(courses, { fields: [favorites.courseId], references: [courses.id] }),
}));

export const userPreferencesRelations = relations(userPreferences, ({ one }) => ({
  user: one(users, { fields: [userPreferences.userId], references: [users.id] }),
}));

// Achievements (badge definitions)
export const achievements = pgTable("achievements", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  color: text("color").notNull(),
  criteria: jsonb("criteria").notNull(),
  order: integer("order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// User Achievements (which users have unlocked which badges)
export const userAchievements = pgTable("user_achievements", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  achievementId: uuid("achievement_id").references(() => achievements.id, { onDelete: "cascade" }).notNull(),
  unlockedAt: timestamp("unlocked_at").defaultNow(),
}, (table) => [
  unique("user_achievements_user_achievement_unique").on(table.userId, table.achievementId),
]);

export const achievementsRelations = relations(achievements, ({ many }) => ({
  userAchievements: many(userAchievements),
}));

export const userAchievementsRelations = relations(userAchievements, ({ one }) => ({
  user: one(users, { fields: [userAchievements.userId], references: [users.id] }),
  achievement: one(achievements, { fields: [userAchievements.achievementId], references: [achievements.id] }),
}));

// Learning Activity (daily tracking)
export const learningActivity = pgTable("learning_activity", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  date: date("date", { mode: "date" }).notNull(),
  minutesLearned: integer("minutes_learned").default(0),
  lessonsCompleted: integer("lessons_completed").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  unique("learning_activity_user_date_unique").on(table.userId, table.date),
]);

export const learningActivityRelations = relations(learningActivity, ({ one }) => ({
  user: one(users, { fields: [learningActivity.userId], references: [users.id] }),
}));

// Learning Paths (course sequences/programs)
export const learningPaths = pgTable("learning_paths", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  category: text("category"),
  difficulty: difficultyEnum("difficulty").default("beginner"),
  estimatedHours: integer("estimated_hours").default(0),
  isPublished: boolean("is_published").default(false),
  isFeatured: boolean("is_featured").default(false),
  createdById: uuid("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Junction table: courses in a learning path (with order)
export const learningPathCourses = pgTable("learning_path_courses", {
  id: uuid("id").primaryKey().defaultRandom(),
  learningPathId: uuid("learning_path_id").references(() => learningPaths.id, { onDelete: "cascade" }).notNull(),
  courseId: uuid("course_id").references(() => courses.id, { onDelete: "cascade" }).notNull(),
  order: integer("order").default(0),
  isRequired: boolean("is_required").default(true),
}, (table) => [
  unique("learning_path_courses_unique").on(table.learningPathId, table.courseId),
]);

// User enrollment in learning paths
export const learningPathEnrollments = pgTable("learning_path_enrollments", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  learningPathId: uuid("learning_path_id").references(() => learningPaths.id, { onDelete: "cascade" }).notNull(),
  status: enrollmentStatusEnum("status").default("active"),
  progress: integer("progress").default(0),
  enrolledAt: timestamp("enrolled_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  dueDate: timestamp("due_date"),
}, (table) => [
  unique("learning_path_enrollments_unique").on(table.userId, table.learningPathId),
]);

// Learning Path Relations
export const learningPathsRelations = relations(learningPaths, ({ one, many }) => ({
  createdBy: one(users, { fields: [learningPaths.createdById], references: [users.id] }),
  courses: many(learningPathCourses),
  enrollments: many(learningPathEnrollments),
}));

export const learningPathCoursesRelations = relations(learningPathCourses, ({ one }) => ({
  learningPath: one(learningPaths, { fields: [learningPathCourses.learningPathId], references: [learningPaths.id] }),
  course: one(courses, { fields: [learningPathCourses.courseId], references: [courses.id] }),
}));

export const learningPathEnrollmentsRelations = relations(learningPathEnrollments, ({ one }) => ({
  user: one(users, { fields: [learningPathEnrollments.userId], references: [users.id] }),
  learningPath: one(learningPaths, { fields: [learningPathEnrollments.learningPathId], references: [learningPaths.id] }),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  preferences: one(userPreferences),
  enrollments: many(enrollments),
  favorites: many(favorites),
  certificates: many(certificates),
  lessonProgress: many(lessonProgress),
  quizAttempts: many(quizAttempts),
  createdCourses: many(courses),
  userAchievements: many(userAchievements),
  learningActivity: many(learningActivity),
  learningPathEnrollments: many(learningPathEnrollments),
  createdLearningPaths: many(learningPaths),
  notifications: many(notifications),
}));

// Notification Types
export const notificationTypeEnum = pgEnum("notification_type", [
  "course_completed",
  "certificate_earned",
  "achievement_unlocked",
  "reminder",
  "system",
]);

// Notifications
export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  type: notificationTypeEnum("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, { fields: [notifications.userId], references: [users.id] }),
}));

export const quizAttemptsRelations = relations(quizAttempts, ({ one }) => ({
  user: one(users, { fields: [quizAttempts.userId], references: [users.id] }),
  lesson: one(lessons, { fields: [quizAttempts.lessonId], references: [lessons.id] }),
}));

// Organization/Library Features - global feature toggles for the organization
export const organizationFeatures = pgTable("organization_features", {
  id: uuid("id").primaryKey().defaultRandom(),
  // Core Features
  gamificationEnabled: boolean("gamification_enabled").default(true),
  notificationsEnabled: boolean("notifications_enabled").default(true),
  trainingEnabled: boolean("training_enabled").default(true),
  focusModesEnabled: boolean("focus_modes_enabled").default(true),
  accessibilityEnabled: boolean("accessibility_enabled").default(true),
  // Feature Configurations
  enabledFocusModes: text("enabled_focus_modes").array().default(["default", "quick_scan", "deep_dive"]),
  enabledThemes: text("enabled_themes").array().default(["light", "dark", "system"]),
  enabledFontSizes: text("enabled_font_sizes").array().default(["small", "medium", "large"]),
  // Notification Types
  enabledNotificationTypes: text("enabled_notification_types").array().default(["course_completed", "certificate_earned", "achievement_unlocked", "reminder"]),
  // Defaults & Settings
  defaultDailyGoalMinutes: integer("default_daily_goal_minutes").default(30),
  defaultFocusMode: text("default_focus_mode").default("default"),
  maxConcurrentCourses: integer("max_concurrent_courses").default(10),
  // Metadata
  configuration: jsonb("configuration"), // additional org-specific settings
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: uuid("updated_by").references(() => users.id),
});
