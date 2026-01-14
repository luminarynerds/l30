import { describe, it, expect, vi, beforeEach } from "vitest";
import { createTestResource } from "@/test/setup";

// Mock db module
const mockDb = {
  select: vi.fn().mockReturnThis(),
  from: vi.fn().mockReturnThis(),
  where: vi.fn().mockReturnThis(),
  orderBy: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  values: vi.fn().mockReturnThis(),
  returning: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  set: vi.fn().mockReturnThis(),
  delete: vi.fn().mockReturnThis(),
  query: {
    lessons: {
      findFirst: vi.fn(),
    },
    courses: {
      findFirst: vi.fn(),
    },
  },
};

vi.mock("@/db", () => ({
  db: mockDb,
}));

// Mock schema
vi.mock("@/db/schema", () => ({
  lessonResources: {
    id: "id",
    lessonId: "lessonId",
    title: "title",
    order: "order",
    type: "type",
  },
  lessons: { id: "id", moduleId: "moduleId" },
  modules: { courseId: "courseId" },
}));

describe("lesson-resources actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock lesson lookup for revalidatePath
    mockDb.query.lessons.findFirst.mockResolvedValue(null);
  });

  describe("getResourcesForLesson", () => {
    it("should return resources ordered by order field", async () => {
      const testResources = [
        createTestResource({ order: 0, title: "First" }),
        createTestResource({ id: "resource-2", order: 1, title: "Second" }),
      ];

      mockDb.orderBy.mockResolvedValueOnce(testResources);

      const { getResourcesForLesson } = await import("../lesson-resources");

      const result = await getResourcesForLesson("test-lesson-id");

      expect(result).toHaveLength(2);
      expect(result[0].title).toBe("First");
      expect(result[1].title).toBe("Second");
    });

    it("should return empty array when no resources exist", async () => {
      mockDb.orderBy.mockResolvedValueOnce([]);

      const { getResourcesForLesson } = await import("../lesson-resources");

      const result = await getResourcesForLesson("test-lesson-id");

      expect(result).toEqual([]);
    });
  });

  describe("addResource", () => {
    it("should create resource with auto-incremented order", async () => {
      const newResource = createTestResource();

      mockDb.orderBy.mockResolvedValueOnce([{ order: 2 }]);
      mockDb.returning.mockResolvedValueOnce([newResource]);

      const { addResource } = await import("../lesson-resources");

      const result = await addResource("test-lesson-id", {
        title: "New Resource",
        type: "pdf",
        url: "https://example.com/new.pdf",
      });

      expect(result.id).toBe(newResource.id);
      expect(mockDb.insert).toHaveBeenCalled();
    });

    it("should set order to 0 when no existing resources", async () => {
      const newResource = createTestResource({ order: 0 });

      mockDb.orderBy.mockResolvedValueOnce([]);
      mockDb.returning.mockResolvedValueOnce([newResource]);

      const { addResource } = await import("../lesson-resources");

      await addResource("test-lesson-id", {
        title: "First Resource",
        type: "pdf",
        url: "https://example.com/first.pdf",
      });

      expect(mockDb.values).toHaveBeenCalledWith(
        expect.objectContaining({ order: 0 })
      );
    });

    it("should accept optional description and fileSize", async () => {
      const newResource = createTestResource({
        description: "Test description",
        fileSize: 2048,
      });

      mockDb.orderBy.mockResolvedValueOnce([]);
      mockDb.returning.mockResolvedValueOnce([newResource]);

      const { addResource } = await import("../lesson-resources");

      await addResource("test-lesson-id", {
        title: "Resource with extras",
        type: "document",
        url: "https://example.com/doc.pdf",
        description: "Test description",
        fileSize: 2048,
      });

      expect(mockDb.values).toHaveBeenCalledWith(
        expect.objectContaining({
          description: "Test description",
          fileSize: 2048,
        })
      );
    });
  });

  describe("updateResource", () => {
    it("should update resource and return updated value", async () => {
      const updatedResource = createTestResource({ title: "Updated Title" });

      mockDb.returning.mockResolvedValueOnce([updatedResource]);

      const { updateResource } = await import("../lesson-resources");

      const result = await updateResource("test-resource-id", {
        title: "Updated Title",
      });

      expect(result?.title).toBe("Updated Title");
      expect(mockDb.update).toHaveBeenCalled();
    });

    it("should return null when resource not found", async () => {
      mockDb.returning.mockResolvedValueOnce([]);

      const { updateResource } = await import("../lesson-resources");

      const result = await updateResource("nonexistent-id", {
        title: "Updated Title",
      });

      expect(result).toBeNull();
    });
  });

  describe("deleteResource", () => {
    it("should delete resource and return deleted value", async () => {
      const deletedResource = createTestResource();

      mockDb.returning.mockResolvedValueOnce([deletedResource]);

      const { deleteResource } = await import("../lesson-resources");

      const result = await deleteResource("test-resource-id");

      expect(result?.id).toBe(deletedResource.id);
      expect(mockDb.delete).toHaveBeenCalled();
    });

    it("should return null when resource not found", async () => {
      mockDb.returning.mockResolvedValueOnce([]);

      const { deleteResource } = await import("../lesson-resources");

      const result = await deleteResource("nonexistent-id");

      expect(result).toBeNull();
    });
  });

  describe("reorderResources", () => {
    it("should update order for each resource ID", async () => {
      const { reorderResources } = await import("../lesson-resources");

      await reorderResources("test-lesson-id", [
        "resource-1",
        "resource-2",
        "resource-3",
      ]);

      expect(mockDb.update).toHaveBeenCalledTimes(3);
      expect(mockDb.set).toHaveBeenCalledWith({ order: 0 });
      expect(mockDb.set).toHaveBeenCalledWith({ order: 1 });
      expect(mockDb.set).toHaveBeenCalledWith({ order: 2 });
    });

    it("should handle empty array", async () => {
      const { reorderResources } = await import("../lesson-resources");

      await reorderResources("test-lesson-id", []);

      expect(mockDb.update).not.toHaveBeenCalled();
    });
  });
});
