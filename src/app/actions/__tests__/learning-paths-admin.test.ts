import { describe, it, expect, vi, beforeEach } from "vitest";
import { createTestLearningPath, createTestCourse, createTestUser } from "@/test/setup";

// Mock db module
const mockDb = {
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn().mockReturnThis(),
  innerJoin: vi.fn().mockReturnThis(),
  orderBy: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  values: vi.fn().mockReturnThis(),
  returning: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  set: vi.fn().mockReturnThis(),
  delete: vi.fn().mockReturnThis(),
  query: {
    users: {
      findFirst: vi.fn(),
    },
    learningPaths: {
      findFirst: vi.fn(),
    },
    learningPathCourses: {
      findFirst: vi.fn(),
    },
  },
};

vi.mock("@/db", () => ({
  db: mockDb,
}));

// Mock schema
vi.mock("@/db/schema", () => ({
  learningPaths: {
    id: "id",
    title: "title",
    slug: "slug",
    isPublished: "isPublished",
    createdAt: "createdAt",
  },
  learningPathCourses: {
    learningPathId: "learningPathId",
    courseId: "courseId",
    order: "order",
    isRequired: "isRequired",
  },
  courses: { id: "id", title: "title", slug: "slug", isPublished: "isPublished" },
  users: { id: "id", role: "role" },
}));

// Mock supabase
const mockGetUser = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(() => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

// Mock auth
vi.mock("@/lib/auth", () => ({
  AuthorizationError: class AuthorizationError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "AuthorizationError";
    }
  },
}));

// Mock validation
vi.mock("@/lib/validation", () => ({
  uuidSchema: {
    parse: (val: string) => val,
  },
}));

describe("learning-paths-admin actions", () => {
  const adminUser = createTestUser({ id: "admin-id", role: "admin" });

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: adminUser.id } },
      error: null,
    });
    mockDb.query.users.findFirst.mockResolvedValue({ role: "admin" });
    mockDb.query.learningPaths.findFirst.mockReset();
    mockDb.query.learningPathCourses.findFirst.mockReset();
  });

  describe("getAllLearningPaths", () => {
    it("should return all learning paths for admin", async () => {
      const testPath = createTestLearningPath();

      mockDb.orderBy.mockResolvedValueOnce([testPath]);

      const { getAllLearningPaths } = await import("../learning-paths-admin");

      const result = await getAllLearningPaths();

      expect(result).toHaveLength(1);
      expect(result[0].title).toBe(testPath.title);
    });

    it("should throw when user is not admin", async () => {
      mockGetUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      const { getAllLearningPaths } = await import("../learning-paths-admin");

      await expect(getAllLearningPaths()).rejects.toThrow("Not authenticated");
    });
  });

  describe("getLearningPathDetails", () => {
    it("should return path with courses", async () => {
      const testPath = createTestLearningPath();
      const testCourse = createTestCourse();

      mockDb.query.learningPaths.findFirst.mockResolvedValueOnce(testPath);
      mockDb.orderBy.mockResolvedValueOnce([
        {
          id: "path-course-id",
          courseId: testCourse.id,
          order: 0,
          isRequired: true,
          course: testCourse,
        },
      ]);

      const { getLearningPathDetails } = await import("../learning-paths-admin");

      const result = await getLearningPathDetails(testPath.id);

      expect(result.title).toBe(testPath.title);
      expect(result.courses).toHaveLength(1);
    });

    it("should throw when path not found", async () => {
      mockDb.query.learningPaths.findFirst.mockResolvedValueOnce(null);

      const { getLearningPathDetails } = await import("../learning-paths-admin");

      await expect(getLearningPathDetails("nonexistent-id")).rejects.toThrow(
        "Learning path not found"
      );
    });
  });

  describe("publishLearningPath", () => {
    it("should update isPublished to true", async () => {
      const testPath = createTestLearningPath({ isPublished: false });

      mockDb.where.mockResolvedValueOnce([]);

      const { publishLearningPath } = await import("../learning-paths-admin");

      await publishLearningPath(testPath.id);

      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalledWith(
        expect.objectContaining({ isPublished: true })
      );
    });
  });

  describe("unpublishLearningPath", () => {
    it("should update isPublished to false", async () => {
      const testPath = createTestLearningPath({ isPublished: true });

      mockDb.where.mockResolvedValueOnce([]);

      const { unpublishLearningPath } = await import("../learning-paths-admin");

      await unpublishLearningPath(testPath.id);

      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalledWith(
        expect.objectContaining({ isPublished: false })
      );
    });
  });

  describe("addCourseToPath", () => {
    it("should add course to learning path", async () => {
      const testPath = createTestLearningPath();
      const testCourse = createTestCourse();

      mockDb.query.learningPathCourses.findFirst.mockResolvedValueOnce({ order: 0 });

      const { addCourseToPath } = await import("../learning-paths-admin");

      await addCourseToPath(testPath.id, testCourse.id);

      expect(mockDb.insert).toHaveBeenCalled();
    });
  });

  describe("removeCourseFromPath", () => {
    it("should remove course from learning path", async () => {
      const testPath = createTestLearningPath();
      const testCourse = createTestCourse();

      const { removeCourseFromPath } = await import("../learning-paths-admin");

      await removeCourseFromPath(testPath.id, testCourse.id);

      expect(mockDb.delete).toHaveBeenCalled();
    });
  });

  describe("reorderPathCourses", () => {
    it("should update order for each course", async () => {
      const testPath = createTestLearningPath();

      const { reorderPathCourses } = await import("../learning-paths-admin");

      await reorderPathCourses(testPath.id, ["course-1", "course-2", "course-3"]);

      expect(mockDb.update).toHaveBeenCalledTimes(3);
    });
  });

  describe("togglePathCourseRequired", () => {
    it("should update isRequired for course", async () => {
      const testPath = createTestLearningPath();
      const testCourse = createTestCourse();

      const { togglePathCourseRequired } = await import("../learning-paths-admin");

      await togglePathCourseRequired(testPath.id, testCourse.id, true);

      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalledWith({ isRequired: true });
    });
  });

  describe("getAvailableCoursesForPath", () => {
    it("should return courses not in path", async () => {
      const testPath = createTestLearningPath();
      const testCourse = createTestCourse();

      mockDb.where.mockResolvedValueOnce([{ courseId: "existing-course-id" }]);
      mockDb.orderBy.mockResolvedValueOnce([testCourse]);

      const { getAvailableCoursesForPath } = await import("../learning-paths-admin");

      const result = await getAvailableCoursesForPath(testPath.id);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(testCourse.id);
    });
  });
});
