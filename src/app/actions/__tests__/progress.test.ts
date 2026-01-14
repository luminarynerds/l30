import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockDb, mockSupabase, mockRequireUser } = vi.hoisted(() => {
  const chainable = {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([]),
    groupBy: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([]),
  };

  const mockSupabase = {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: '123e4567-e89b-12d3-a456-426614174000' } },
        error: null,
      }),
    },
  };

  return {
    mockDb: chainable,
    mockSupabase,
    mockRequireUser: vi.fn().mockResolvedValue({ id: '123e4567-e89b-12d3-a456-426614174000' }),
  };
});

vi.mock('@/db', () => ({ db: mockDb }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockResolvedValue(mockSupabase),
}));
vi.mock('@/lib/auth', () => ({
  requireUser: mockRequireUser,
  getOptionalUser: vi.fn().mockResolvedValue({ id: '123e4567-e89b-12d3-a456-426614174000' }),
  AuthenticationError: class extends Error {},
}));
vi.mock('@/lib/progress-utils', () => ({
  calculateCourseProgressPercentage: vi.fn().mockResolvedValue(50),
}));
vi.mock('../enrollments', () => ({
  recalculateEnrollmentProgress: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../activity', () => ({
  recordActivity: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../achievements', () => ({
  checkAndUnlockAchievements: vi.fn().mockResolvedValue(undefined),
}));

import { markLessonComplete, markLessonIncomplete, getLessonProgress, calculateCourseProgress, getCompletedLessonIds } from '../progress';

const mockUser = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  email: 'test@example.com',
  name: 'Test User',
};

const mockCourse = {
  id: '223e4567-e89b-12d3-a456-426614174000',
  title: 'Test Course',
  slug: 'test-course',
};

const mockEnrollment = {
  id: '323e4567-e89b-12d3-a456-426614174000',
  userId: mockUser.id,
  courseId: mockCourse.id,
  status: 'active' as const,
  progress: 50,
};

const mockLesson = {
  id: '723e4567-e89b-12d3-a456-426614174000',
  moduleId: '823e4567-e89b-12d3-a456-426614174000',
  title: 'Test Lesson',
  durationMinutes: 10,
};

const mockLessonProgress = {
  id: '923e4567-e89b-12d3-a456-426614174000',
  userId: mockUser.id,
  lessonId: mockLesson.id,
  completed: true,
  completedAt: new Date(),
};

describe('progress actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUser.mockResolvedValue({ id: mockUser.id });
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUser.id } },
      error: null,
    });
  });

  describe('markLessonComplete', () => {
    it('should throw on invalid lessonId format', async () => {
      await expect(markLessonComplete('invalid-id')).rejects.toThrow();
    });

    it('should throw if user is not enrolled in the course', async () => {
      mockDb.limit
        .mockResolvedValueOnce([{ moduleId: mockLesson.moduleId }])
        .mockResolvedValueOnce([{ courseId: mockCourse.id }])
        .mockResolvedValueOnce([]);

      await expect(markLessonComplete(mockLesson.id)).rejects.toThrow('Must be enrolled in this course');
    });

    it('should return existing progress if already completed', async () => {
      mockDb.limit
        .mockResolvedValueOnce([{ moduleId: mockLesson.moduleId }])
        .mockResolvedValueOnce([{ courseId: mockCourse.id }])
        .mockResolvedValueOnce([mockEnrollment])
        .mockResolvedValueOnce([mockLessonProgress]);

      const result = await markLessonComplete(mockLesson.id);
      expect(result).toEqual(mockLessonProgress);
    });

    it('should create new progress record if not exists', async () => {
      mockDb.limit
        .mockResolvedValueOnce([{ moduleId: mockLesson.moduleId }])
        .mockResolvedValueOnce([{ courseId: mockCourse.id }])
        .mockResolvedValueOnce([mockEnrollment])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([{ moduleId: mockLesson.moduleId, durationMinutes: 10 }])
        .mockResolvedValueOnce([{ courseId: mockCourse.id }]);

      mockDb.returning.mockResolvedValueOnce([mockLessonProgress]);

      const result = await markLessonComplete(mockLesson.id);
      expect(result.completed).toBe(true);
      expect(mockDb.insert).toHaveBeenCalled();
    });

    it('should update existing incomplete progress to complete', async () => {
      const incompleteProgress = { ...mockLessonProgress, completed: false, completedAt: null };

      mockDb.limit
        .mockResolvedValueOnce([{ moduleId: mockLesson.moduleId }])
        .mockResolvedValueOnce([{ courseId: mockCourse.id }])
        .mockResolvedValueOnce([mockEnrollment])
        .mockResolvedValueOnce([incompleteProgress])
        .mockResolvedValueOnce([{ moduleId: mockLesson.moduleId, durationMinutes: 10 }])
        .mockResolvedValueOnce([{ courseId: mockCourse.id }]);

      mockDb.returning.mockResolvedValueOnce([mockLessonProgress]);

      const result = await markLessonComplete(mockLesson.id);
      expect(result.completed).toBe(true);
    });

    it('should throw if user not authenticated', async () => {
      mockRequireUser.mockRejectedValueOnce(new Error('Authentication required'));

      await expect(markLessonComplete(mockLesson.id)).rejects.toThrow('Authentication required');
    });
  });

  describe('markLessonIncomplete', () => {
    it('should throw on invalid lessonId format', async () => {
      await expect(markLessonIncomplete('bad-id')).rejects.toThrow();
    });

    it('should throw if not enrolled', async () => {
      mockDb.limit
        .mockResolvedValueOnce([{ moduleId: mockLesson.moduleId }])
        .mockResolvedValueOnce([{ courseId: mockCourse.id }])
        .mockResolvedValueOnce([]);

      await expect(markLessonIncomplete(mockLesson.id)).rejects.toThrow('Must be enrolled in this course');
    });

    it('should mark lesson as incomplete', async () => {
      const updatedProgress = { ...mockLessonProgress, completed: false, completedAt: null };

      mockDb.limit
        .mockResolvedValueOnce([{ moduleId: mockLesson.moduleId }])
        .mockResolvedValueOnce([{ courseId: mockCourse.id }])
        .mockResolvedValueOnce([mockEnrollment]);

      mockDb.returning.mockResolvedValueOnce([updatedProgress]);

      mockDb.limit
        .mockResolvedValueOnce([{ moduleId: mockLesson.moduleId }])
        .mockResolvedValueOnce([{ courseId: mockCourse.id }]);

      const result = await markLessonIncomplete(mockLesson.id);
      expect(result.completed).toBe(false);
    });
  });

  describe('getLessonProgress', () => {
    it('should throw on invalid courseId', async () => {
      await expect(getLessonProgress('bad-id')).rejects.toThrow();
    });

    it('should return empty array for unauthenticated user', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      const result = await getLessonProgress(mockCourse.id);
      expect(result).toEqual([]);
    });

    it('should return empty array if no lessons in course', async () => {
      mockDb.where.mockResolvedValueOnce([]);

      const result = await getLessonProgress(mockCourse.id);
      expect(result).toEqual([]);
    });

    it('should return progress for course lessons', async () => {
      const lessonIds = [mockLesson.id];
      const progressList = [{
        lessonId: mockLesson.id,
        completed: true,
        completedAt: new Date(),
      }];

      mockDb.where.mockResolvedValueOnce(lessonIds.map(id => ({ id })));
      mockDb.where.mockResolvedValueOnce(progressList);

      const result = await getLessonProgress(mockCourse.id);
      expect(result).toEqual(progressList);
    });
  });

  describe('calculateCourseProgress', () => {
    it('should throw on invalid courseId', async () => {
      await expect(calculateCourseProgress('invalid')).rejects.toThrow();
    });

    it('should return 0 for unauthenticated user', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      const result = await calculateCourseProgress(mockCourse.id);
      expect(result).toBe(0);
    });

    it('should return calculated progress', async () => {
      const result = await calculateCourseProgress(mockCourse.id);
      expect(result).toBe(50);
    });
  });

  describe('getCompletedLessonIds', () => {
    it('should throw on invalid courseId', async () => {
      await expect(getCompletedLessonIds('bad')).rejects.toThrow();
    });

    it('should return empty array for unauthenticated user', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      const result = await getCompletedLessonIds(mockCourse.id);
      expect(result).toEqual([]);
    });

    it('should return empty array if no lessons in course', async () => {
      mockDb.where.mockResolvedValueOnce([]);

      const result = await getCompletedLessonIds(mockCourse.id);
      expect(result).toEqual([]);
    });

    it('should return only completed lesson IDs', async () => {
      mockDb.where.mockResolvedValueOnce([{ id: mockLesson.id }]);
      mockDb.where.mockResolvedValueOnce([{ lessonId: mockLesson.id }]);

      const result = await getCompletedLessonIds(mockCourse.id);
      expect(result).toContain(mockLesson.id);
    });
  });
});
