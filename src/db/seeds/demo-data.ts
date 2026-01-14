/**
 * Demo seed data for certificates, learning path enrollments, and quiz attempts
 * Requires the AI Literacy course to be seeded first
 */

import { randomUUID } from "crypto";

// Demo user IDs (fixed UUIDs for consistency)
export const demoUsers = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    email: "alice.johnson@example.com",
    name: "Alice Johnson",
    role: "learner",
  },
  {
    id: "22222222-2222-2222-2222-222222222222",
    email: "bob.smith@example.com",
    name: "Bob Smith",
    role: "learner",
  },
  {
    id: "33333333-3333-3333-3333-333333333333",
    email: "carol.williams@example.com",
    name: "Carol Williams",
    role: "learner",
  },
  {
    id: "44444444-4444-4444-4444-444444444444",
    email: "david.brown@example.com",
    name: "David Brown",
    role: "instructor",
  },
  {
    id: "55555555-5555-5555-5555-555555555555",
    email: "eva.martinez@example.com",
    name: "Eva Martinez",
    role: "admin",
  },
];

// Demo learning path
export const demoLearningPath = {
  title: "Library Professional Certification",
  slug: "library-professional-certification",
  description: "Complete path to becoming a certified library professional with AI literacy skills. Covers foundational knowledge, practical implementation, and advanced topics.",
  category: "Professional Development",
  difficulty: "beginner" as const,
  estimatedHours: 8,
  isPublished: true,
  isFeatured: true,
};

// Helper to generate verification codes
function generateVerificationCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 12; i++) {
    if (i > 0 && i % 4 === 0) code += "-";
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// Demo certificates (will be linked to users and courses during seeding)
export const demoCertificates = [
  {
    userId: demoUsers[0].id, // Alice
    verificationCode: "CERT-ABCD-1234-EFGH",
    issuedDaysAgo: 7,
  },
  {
    userId: demoUsers[1].id, // Bob
    verificationCode: "CERT-IJKL-5678-MNOP",
    issuedDaysAgo: 14,
  },
  {
    userId: demoUsers[2].id, // Carol
    verificationCode: "CERT-QRST-9012-UVWX",
    issuedDaysAgo: 3,
  },
];

// Demo enrollments (course enrollments)
export const demoEnrollments = [
  {
    userId: demoUsers[0].id, // Alice - completed
    status: "completed" as const,
    progress: 100,
    enrolledDaysAgo: 30,
    completedDaysAgo: 7,
  },
  {
    userId: demoUsers[1].id, // Bob - completed
    status: "completed" as const,
    progress: 100,
    enrolledDaysAgo: 45,
    completedDaysAgo: 14,
  },
  {
    userId: demoUsers[2].id, // Carol - completed
    status: "completed" as const,
    progress: 100,
    enrolledDaysAgo: 20,
    completedDaysAgo: 3,
  },
  {
    userId: demoUsers[3].id, // David - in progress
    status: "active" as const,
    progress: 65,
    enrolledDaysAgo: 10,
  },
  {
    userId: demoUsers[4].id, // Eva - just started
    status: "active" as const,
    progress: 20,
    enrolledDaysAgo: 2,
  },
];

// Demo learning path enrollments
export const demoLearningPathEnrollments = [
  {
    userId: demoUsers[0].id, // Alice - completed path
    status: "completed" as const,
    progress: 100,
    enrolledDaysAgo: 30,
    completedDaysAgo: 7,
  },
  {
    userId: demoUsers[1].id, // Bob - in progress
    status: "active" as const,
    progress: 75,
    enrolledDaysAgo: 45,
  },
  {
    userId: demoUsers[2].id, // Carol - completed
    status: "completed" as const,
    progress: 100,
    enrolledDaysAgo: 20,
    completedDaysAgo: 3,
  },
  {
    userId: demoUsers[3].id, // David - in progress
    status: "active" as const,
    progress: 40,
    enrolledDaysAgo: 15,
  },
];

// Demo quiz attempts (for quiz lessons)
export const demoQuizAttempts = [
  // Alice's attempts - all passed
  {
    userId: demoUsers[0].id,
    quizTitle: "Research Foundations Quiz",
    score: 100,
    passed: true,
    totalQuestions: 5,
    correctAnswers: 5,
    attemptNumber: 1,
    answers: { "rf-1": 1, "rf-2": 2, "rf-3": 1, "rf-4": false, "rf-5": 2 },
    completedDaysAgo: 20,
  },
  {
    userId: demoUsers[0].id,
    quizTitle: "Phase 1 Self-Assessment",
    score: 100,
    passed: true,
    totalQuestions: 4,
    correctAnswers: 4,
    attemptNumber: 1,
    answers: { "p1-1": 1, "p1-2": false, "p1-3": 3, "p1-4": 2 },
    completedDaysAgo: 18,
  },
  {
    userId: demoUsers[0].id,
    quizTitle: "Phase 2 Knowledge Check",
    score: 100,
    passed: true,
    totalQuestions: 4,
    correctAnswers: 4,
    attemptNumber: 1,
    answers: { "p2-1": 1, "p2-2": 1, "p2-3": true, "p2-4": 2 },
    completedDaysAgo: 14,
  },
  {
    userId: demoUsers[0].id,
    quizTitle: "Phase 3 Facilitation Check",
    score: 100,
    passed: true,
    totalQuestions: 4,
    correctAnswers: 4,
    attemptNumber: 1,
    answers: { "p3-1": 2, "p3-2": false, "p3-3": 1, "p3-4": 2 },
    completedDaysAgo: 10,
  },
  {
    userId: demoUsers[0].id,
    quizTitle: "Final Assessment",
    score: 88,
    passed: true,
    totalQuestions: 8,
    correctAnswers: 7,
    attemptNumber: 1,
    answers: { "final-1": 2, "final-2": 1, "final-3": false, "final-4": 2, "final-5": 1, "final-6": true, "final-7": 2, "final-8": 2 },
    completedDaysAgo: 7,
  },
  // Bob's attempts - passed with some retries
  {
    userId: demoUsers[1].id,
    quizTitle: "Research Foundations Quiz",
    score: 60,
    passed: false,
    totalQuestions: 5,
    correctAnswers: 3,
    attemptNumber: 1,
    answers: { "rf-1": 0, "rf-2": 2, "rf-3": 0, "rf-4": false, "rf-5": 2 },
    completedDaysAgo: 40,
  },
  {
    userId: demoUsers[1].id,
    quizTitle: "Research Foundations Quiz",
    score: 80,
    passed: true,
    totalQuestions: 5,
    correctAnswers: 4,
    attemptNumber: 2,
    answers: { "rf-1": 1, "rf-2": 2, "rf-3": 1, "rf-4": true, "rf-5": 2 },
    completedDaysAgo: 38,
  },
  {
    userId: demoUsers[1].id,
    quizTitle: "Final Assessment",
    score: 75,
    passed: false,
    totalQuestions: 8,
    correctAnswers: 6,
    attemptNumber: 1,
    answers: { "final-1": 0, "final-2": 1, "final-3": true, "final-4": 2, "final-5": 1, "final-6": true, "final-7": 2, "final-8": 2 },
    completedDaysAgo: 16,
  },
  {
    userId: demoUsers[1].id,
    quizTitle: "Final Assessment",
    score: 88,
    passed: true,
    totalQuestions: 8,
    correctAnswers: 7,
    attemptNumber: 2,
    answers: { "final-1": 2, "final-2": 1, "final-3": false, "final-4": 2, "final-5": 0, "final-6": true, "final-7": 2, "final-8": 2 },
    completedDaysAgo: 14,
  },
  // Carol's attempts - solid performance
  {
    userId: demoUsers[2].id,
    quizTitle: "Research Foundations Quiz",
    score: 80,
    passed: true,
    totalQuestions: 5,
    correctAnswers: 4,
    attemptNumber: 1,
    answers: { "rf-1": 1, "rf-2": 2, "rf-3": 1, "rf-4": false, "rf-5": 0 },
    completedDaysAgo: 15,
  },
  {
    userId: demoUsers[2].id,
    quizTitle: "Final Assessment",
    score: 100,
    passed: true,
    totalQuestions: 8,
    correctAnswers: 8,
    attemptNumber: 1,
    answers: { "final-1": 2, "final-2": 1, "final-3": false, "final-4": 2, "final-5": 1, "final-6": true, "final-7": 2, "final-8": 2 },
    completedDaysAgo: 3,
  },
  // David's attempts - in progress
  {
    userId: demoUsers[3].id,
    quizTitle: "Research Foundations Quiz",
    score: 80,
    passed: true,
    totalQuestions: 5,
    correctAnswers: 4,
    attemptNumber: 1,
    answers: { "rf-1": 1, "rf-2": 2, "rf-3": 0, "rf-4": false, "rf-5": 2 },
    completedDaysAgo: 8,
  },
  {
    userId: demoUsers[3].id,
    quizTitle: "Phase 1 Self-Assessment",
    score: 100,
    passed: true,
    totalQuestions: 4,
    correctAnswers: 4,
    attemptNumber: 1,
    answers: { "p1-1": 1, "p1-2": false, "p1-3": 3, "p1-4": 2 },
    completedDaysAgo: 5,
  },
];

// Demo learning activity (daily tracking for streak feature)
export const demoLearningActivity = [
  // Alice - consistent learner
  { userId: demoUsers[0].id, daysAgo: 0, minutesLearned: 45, lessonsCompleted: 2 },
  { userId: demoUsers[0].id, daysAgo: 1, minutesLearned: 30, lessonsCompleted: 1 },
  { userId: demoUsers[0].id, daysAgo: 2, minutesLearned: 60, lessonsCompleted: 3 },
  { userId: demoUsers[0].id, daysAgo: 3, minutesLearned: 25, lessonsCompleted: 1 },
  { userId: demoUsers[0].id, daysAgo: 4, minutesLearned: 40, lessonsCompleted: 2 },
  { userId: demoUsers[0].id, daysAgo: 5, minutesLearned: 55, lessonsCompleted: 2 },
  { userId: demoUsers[0].id, daysAgo: 6, minutesLearned: 35, lessonsCompleted: 1 },
  // Bob - sporadic learner
  { userId: demoUsers[1].id, daysAgo: 0, minutesLearned: 20, lessonsCompleted: 1 },
  { userId: demoUsers[1].id, daysAgo: 3, minutesLearned: 90, lessonsCompleted: 4 },
  { userId: demoUsers[1].id, daysAgo: 7, minutesLearned: 45, lessonsCompleted: 2 },
  // Carol - weekend learner
  { userId: demoUsers[2].id, daysAgo: 0, minutesLearned: 120, lessonsCompleted: 5 },
  { userId: demoUsers[2].id, daysAgo: 1, minutesLearned: 90, lessonsCompleted: 4 },
  // David - new learner
  { userId: demoUsers[3].id, daysAgo: 0, minutesLearned: 30, lessonsCompleted: 1 },
  { userId: demoUsers[3].id, daysAgo: 1, minutesLearned: 45, lessonsCompleted: 2 },
  { userId: demoUsers[3].id, daysAgo: 2, minutesLearned: 60, lessonsCompleted: 2 },
];

// Demo lesson progress (which lessons each user has completed)
export const demoLessonProgress = {
  // Alice - completed all
  [demoUsers[0].id]: "all",
  // Bob - completed all
  [demoUsers[1].id]: "all",
  // Carol - completed all
  [demoUsers[2].id]: "all",
  // David - partially complete (first 3 modules)
  [demoUsers[3].id]: [0, 1, 2], // module indices
  // Eva - just started (first module only)
  [demoUsers[4].id]: [0], // module indices
};
