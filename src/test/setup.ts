import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// Mock next/cache
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

// Mock next/navigation
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  })),
}));

// Mock @/lib/supabase/server
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(() => ({
    auth: {
      getUser: vi.fn(() => ({
        data: { user: { id: "test-user-id", email: "test@example.com" } },
        error: null,
      })),
    },
  })),
}));

// Test data factories
export function createTestUser(overrides = {}) {
  return {
    id: "test-user-id",
    email: "test@example.com",
    name: "Test User",
    role: "learner",
    ...overrides,
  };
}

export function createTestCourse(overrides = {}) {
  return {
    id: "test-course-id",
    title: "Test Course",
    slug: "test-course",
    description: "A test course",
    isPublished: true,
    category: "Technology",
    difficulty: "beginner",
    ...overrides,
  };
}

export function createTestCertificate(overrides = {}) {
  return {
    id: "test-certificate-id",
    userId: "test-user-id",
    courseId: "test-course-id",
    issuedAt: new Date("2025-01-01"),
    pdfUrl: null,
    verificationCode: "ABC123DEF456",
    ...overrides,
  };
}

export function createTestLearningPath(overrides = {}) {
  return {
    id: "test-learning-path-id",
    title: "Test Learning Path",
    slug: "test-learning-path",
    description: "A test learning path",
    isPublished: true,
    isFeatured: false,
    category: "Technology",
    difficulty: "beginner",
    estimatedHours: 10,
    ...overrides,
  };
}

export function createTestResource(overrides = {}) {
  return {
    id: "test-resource-id",
    lessonId: "test-lesson-id",
    title: "Test Resource",
    description: "A test resource",
    type: "pdf" as const,
    url: "https://example.com/resource.pdf",
    fileSize: 1024,
    order: 0,
    isRequired: false,
    createdAt: new Date("2025-01-01"),
    ...overrides,
  };
}
