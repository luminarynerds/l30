import { describe, it, expect, vi, beforeEach } from "vitest";
import { createTestUser, createTestCourse } from "@/test/setup";

// Mock db module
const mockDb = {
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn().mockReturnThis(),
  innerJoin: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  orderBy: vi.fn().mockReturnThis(),
  groupBy: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  values: vi.fn().mockReturnThis(),
  returning: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  set: vi.fn().mockReturnThis(),
  delete: vi.fn().mockReturnThis(),
};

vi.mock("@/db", () => ({
  db: mockDb,
}));

// Mock schema
vi.mock("@/db/schema", () => ({
  users: { id: "id", email: "email", name: "name", role: "role", createdAt: "createdAt" },
  enrollments: { userId: "userId", courseId: "courseId", status: "status", id: "id" },
  courses: { id: "id", title: "title", slug: "slug", isPublished: "isPublished" },
  lessonProgress: {},
  lessons: {},
  modules: {},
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

describe("user-management actions", () => {
  const adminUser = createTestUser({ id: "admin-id", role: "admin" });

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: adminUser.id } },
      error: null,
    });
    // Mock admin check
    mockDb.limit.mockResolvedValue([{ role: "admin" }]);
  });

  describe("getAllUsers", () => {
    it("should return all users with enrollment counts", async () => {
      const testUsers = [
        createTestUser({ id: "user-1", name: "User One" }),
        createTestUser({ id: "user-2", name: "User Two" }),
      ];

      mockDb.orderBy.mockResolvedValueOnce(testUsers);
      mockDb.groupBy.mockResolvedValueOnce([
        { userId: "user-1", total: 5, completed: 2 },
        { userId: "user-2", total: 3, completed: 1 },
      ]);

      const { getAllUsers } = await import("../user-management");

      const result = await getAllUsers();

      expect(result).toHaveLength(2);
      expect(result[0].enrollmentCount).toBe(5);
      expect(result[0].completedCourses).toBe(2);
      expect(result[1].enrollmentCount).toBe(3);
    });

    it("should throw when user is not admin", async () => {
      mockGetUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      const { getAllUsers } = await import("../user-management");

      await expect(getAllUsers()).rejects.toThrow("Not authenticated");
    });

    it("should throw when user is not admin role", async () => {
      mockGetUser.mockResolvedValueOnce({
        data: { user: { id: "learner-id" } },
        error: null,
      });
      mockDb.limit.mockResolvedValueOnce([{ role: "learner" }]);

      const { getAllUsers } = await import("../user-management");

      await expect(getAllUsers()).rejects.toThrow("Admin role required");
    });
  });

  describe("getUserDetails", () => {
    it("should return user with enrollments", async () => {
      const testUser = createTestUser();
      const testCourse = createTestCourse();

      mockDb.limit
        .mockResolvedValueOnce([{ role: "admin" }])
        .mockResolvedValueOnce([testUser]);
      mockDb.orderBy.mockResolvedValueOnce([
        {
          id: "enrollment-1",
          status: "active",
          progress: 50,
          course: testCourse,
        },
      ]);

      const { getUserDetails } = await import("../user-management");

      const result = await getUserDetails(testUser.id);

      expect(result.id).toBe(testUser.id);
    });

    it("should throw when user not found", async () => {
      mockDb.limit
        .mockResolvedValueOnce([{ role: "admin" }])
        .mockResolvedValueOnce([]);

      const { getUserDetails } = await import("../user-management");

      await expect(getUserDetails("nonexistent-id")).rejects.toThrow("User not found");
    });
  });

  describe("updateUserRole", () => {
    it("should update user role", async () => {
      const testUser = createTestUser({ id: "target-user-id" });

      mockDb.limit.mockResolvedValueOnce([{ role: "admin" }]);
      mockDb.returning.mockResolvedValueOnce([testUser]);

      const { updateUserRole } = await import("../user-management");

      await updateUserRole(testUser.id, "instructor");

      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalledWith({ role: "instructor" });
    });

    it("should prevent changing own role", async () => {
      mockDb.limit.mockResolvedValueOnce([{ role: "admin" }]);

      const { updateUserRole } = await import("../user-management");

      await expect(updateUserRole(adminUser.id, "learner")).rejects.toThrow(
        "Cannot change your own role"
      );
    });
  });

  describe("bulkUpdateRole", () => {
    it("should update role for multiple users", async () => {
      mockDb.limit.mockResolvedValueOnce([{ role: "admin" }]);

      const { bulkUpdateRole } = await import("../user-management");

      const result = await bulkUpdateRole(["user-1", "user-2", "user-3"], "instructor");

      expect(mockDb.update).toHaveBeenCalled();
      expect(result.updated).toBe(3);
    });

    it("should prevent including admin's own ID", async () => {
      mockDb.limit.mockResolvedValueOnce([{ role: "admin" }]);

      const { bulkUpdateRole } = await import("../user-management");

      await expect(
        bulkUpdateRole([adminUser.id, "user-2"], "learner")
      ).rejects.toThrow("Cannot change your own role");
    });

    it("should validate role value", async () => {
      mockDb.limit.mockResolvedValueOnce([{ role: "admin" }]);

      const { bulkUpdateRole } = await import("../user-management");

      await expect(
        bulkUpdateRole(["user-1"], "invalid-role")
      ).rejects.toThrow();
    });
  });

  describe("bulkAssignCourse", () => {
    it("should assign course to multiple users", async () => {
      const testCourse = createTestCourse();

      mockDb.limit.mockResolvedValueOnce([{ role: "admin" }]);
      mockDb.where
        .mockImplementationOnce(() => mockDb) // for requireAdmin
        .mockResolvedValueOnce([]); // No existing enrollments

      const { bulkAssignCourse } = await import("../user-management");

      const result = await bulkAssignCourse(
        ["user-1", "user-2"],
        testCourse.id
      );

      expect(mockDb.insert).toHaveBeenCalled();
      expect(result.assigned).toBe(2);
      expect(result.updated).toBe(0);
    });

    it("should update existing enrollments", async () => {
      const testCourse = createTestCourse();

      mockDb.limit.mockResolvedValueOnce([{ role: "admin" }]);
      mockDb.where
        .mockImplementationOnce(() => mockDb) // for requireAdmin
        .mockResolvedValueOnce([{ userId: "user-1" }]); // user-1 already enrolled

      const { bulkAssignCourse } = await import("../user-management");

      const result = await bulkAssignCourse(
        ["user-1", "user-2"],
        testCourse.id
      );

      expect(result.assigned).toBe(1); // Only user-2 is new
      expect(result.updated).toBe(1); // user-1 is updated
    });

    it("should accept optional due date", async () => {
      const testCourse = createTestCourse();
      const dueDate = new Date("2025-12-31");

      mockDb.limit.mockResolvedValueOnce([{ role: "admin" }]);
      mockDb.where
        .mockImplementationOnce(() => mockDb) // for requireAdmin
        .mockResolvedValueOnce([]);

      const { bulkAssignCourse } = await import("../user-management");

      await bulkAssignCourse(["user-1"], testCourse.id, { dueDate });

      expect(mockDb.values).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ dueDate }),
        ])
      );
    });
  });

  describe("removeUserEnrollment", () => {
    it("should delete enrollment", async () => {
      mockDb.limit.mockResolvedValueOnce([{ role: "admin" }]);

      const { removeUserEnrollment } = await import("../user-management");

      await removeUserEnrollment("enrollment-id");

      expect(mockDb.delete).toHaveBeenCalled();
    });
  });

  describe("getAssignableCourses", () => {
    it("should return published courses", async () => {
      const publishedCourses = [
        createTestCourse({ id: "course-1", isPublished: true }),
        createTestCourse({ id: "course-2", isPublished: true }),
      ];

      mockDb.limit.mockResolvedValueOnce([{ role: "admin" }]);
      mockDb.orderBy.mockResolvedValueOnce(publishedCourses);

      const { getAssignableCourses } = await import("../user-management");

      const result = await getAssignableCourses();

      expect(result).toHaveLength(2);
    });
  });
});
