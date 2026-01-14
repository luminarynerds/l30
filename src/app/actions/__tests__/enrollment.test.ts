import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockDb, mockRequireUser, mockGetOptionalUser } = vi.hoisted(() => {
  const chainable = {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockResolvedValue([]),
    limit: vi.fn().mockResolvedValue([]),
    groupBy: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([]),
  };

  return {
    mockDb: chainable,
    mockRequireUser: vi.fn().mockResolvedValue({ id: '123e4567-e89b-12d3-a456-426614174000' }),
    mockGetOptionalUser: vi.fn().mockResolvedValue({ id: '123e4567-e89b-12d3-a456-426614174000' }),
  };
});

vi.mock('@/db', () => ({ db: mockDb }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: '123e4567-e89b-12d3-a456-426614174000' } },
        error: null,
      }),
    },
  }),
}));
vi.mock('@/lib/auth', () => ({
  requireUser: mockRequireUser,
  getOptionalUser: mockGetOptionalUser,
  AuthenticationError: class extends Error {},
}));
vi.mock('../achievements', () => ({
  checkAndUnlockAchievements: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../learning-paths', () => ({
  recalculateLearningPathProgress: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../certificates', () => ({
  autoIssueCertificate: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('@/lib/progress-utils', () => ({
  calculateCourseProgressPercentage: vi.fn().mockResolvedValue(50),
}));

import { enrollInCourse, getEnrollment, getEnrollmentBySlug, getUserEnrollments, updateProgress } from '../enrollments';

const mockUser = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  email: 'test@example.com',
  name: 'Test User',
};

const mockCourse = {
  id: '223e4567-e89b-12d3-a456-426614174000',
  title: 'Test Course',
  slug: 'test-course',
  category: 'programming',
  difficulty: 'beginner' as const,
};

const mockEnrollment = {
  id: '323e4567-e89b-12d3-a456-426614174000',
  userId: mockUser.id,
  courseId: mockCourse.id,
  status: 'active' as const,
  progress: 50,
  enrolledAt: new Date(),
};

describe('enrollments actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUser.mockResolvedValue({ id: mockUser.id });
    mockGetOptionalUser.mockResolvedValue({ id: mockUser.id });
  });

  describe('enrollInCourse', () => {
    it('should throw on invalid courseId format', async () => {
      await expect(enrollInCourse('invalid-uuid')).rejects.toThrow();
    });

    it('should return existing enrollment if already enrolled', async () => {
      mockDb.limit.mockResolvedValueOnce([mockEnrollment]);

      const result = await enrollInCourse(mockCourse.id);
      expect(result).toEqual(mockEnrollment);
    });

    it('should create new enrollment if not enrolled', async () => {
      const newEnrollment = { ...mockEnrollment, progress: 0 };
      mockDb.limit.mockResolvedValueOnce([]);
      mockDb.returning.mockResolvedValueOnce([newEnrollment]);

      const result = await enrollInCourse(mockCourse.id);
      expect(result).toEqual(newEnrollment);
      expect(mockDb.insert).toHaveBeenCalled();
    });

    it('should throw if user is not authenticated', async () => {
      mockRequireUser.mockRejectedValueOnce(new Error('Authentication required'));

      await expect(enrollInCourse(mockCourse.id)).rejects.toThrow('Authentication required');
    });
  });

  describe('getEnrollment', () => {
    it('should throw on invalid courseId format', async () => {
      await expect(getEnrollment('bad-id')).rejects.toThrow();
    });

    it('should return null for unauthenticated user', async () => {
      mockGetOptionalUser.mockResolvedValueOnce(null);

      const result = await getEnrollment(mockCourse.id);
      expect(result).toBeNull();
    });

    it('should return null if not enrolled', async () => {
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await getEnrollment(mockCourse.id);
      expect(result).toBeNull();
    });

    it('should return enrollment if enrolled', async () => {
      mockDb.limit.mockResolvedValueOnce([mockEnrollment]);

      const result = await getEnrollment(mockCourse.id);
      expect(result).toEqual(mockEnrollment);
    });
  });

  describe('getEnrollmentBySlug', () => {
    it('should throw on invalid slug format', async () => {
      await expect(getEnrollmentBySlug('')).rejects.toThrow();
    });

    it('should return null for unauthenticated user', async () => {
      mockGetOptionalUser.mockResolvedValueOnce(null);

      const result = await getEnrollmentBySlug('test-course');
      expect(result).toBeNull();
    });

    it('should return null if course not found', async () => {
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await getEnrollmentBySlug('nonexistent-course');
      expect(result).toBeNull();
    });

    it('should return null if not enrolled in course', async () => {
      mockDb.limit
        .mockResolvedValueOnce([{ id: mockCourse.id }])
        .mockResolvedValueOnce([]);

      const result = await getEnrollmentBySlug('test-course');
      expect(result).toBeNull();
    });

    it('should return enrollment if enrolled', async () => {
      mockDb.limit
        .mockResolvedValueOnce([{ id: mockCourse.id }])
        .mockResolvedValueOnce([mockEnrollment]);

      const result = await getEnrollmentBySlug('test-course');
      expect(result).toEqual(mockEnrollment);
    });
  });

  describe('getUserEnrollments', () => {
    it('should return empty array for unauthenticated user', async () => {
      mockGetOptionalUser.mockResolvedValueOnce(null);

      const result = await getUserEnrollments();
      expect(result).toEqual([]);
    });

    it('should return user enrollments with course details', async () => {
      const enrollmentWithCourse = {
        id: mockEnrollment.id,
        status: 'active',
        progress: 50,
        enrolledAt: new Date(),
        completedAt: null,
        course: {
          id: mockCourse.id,
          title: mockCourse.title,
          slug: mockCourse.slug,
          description: 'Test description',
          category: mockCourse.category,
          difficulty: mockCourse.difficulty,
          durationMinutes: 60,
          thumbnailUrl: null,
        },
      };
      mockDb.orderBy.mockResolvedValueOnce([enrollmentWithCourse]);

      const result = await getUserEnrollments();
      expect(result).toHaveLength(1);
      expect(result[0].course.title).toBe(mockCourse.title);
    });
  });

  describe('updateProgress', () => {
    it('should throw on invalid enrollmentId', async () => {
      await expect(updateProgress('bad-id', 50)).rejects.toThrow();
    });

    it('should throw on invalid progress value (negative)', async () => {
      await expect(updateProgress(mockEnrollment.id, -10)).rejects.toThrow();
    });

    it('should throw on invalid progress value (over 100)', async () => {
      await expect(updateProgress(mockEnrollment.id, 150)).rejects.toThrow();
    });

    it('should throw if enrollment not found', async () => {
      mockDb.limit.mockResolvedValueOnce([]);

      await expect(updateProgress(mockEnrollment.id, 50)).rejects.toThrow('Enrollment not found');
    });

    it('should update progress without completing', async () => {
      const updatedEnrollment = { ...mockEnrollment, progress: 50 };
      mockDb.limit.mockResolvedValueOnce([mockEnrollment]);
      mockDb.returning.mockResolvedValueOnce([updatedEnrollment]);

      const result = await updateProgress(mockEnrollment.id, 50);
      expect(result.progress).toBe(50);
    });

    it('should mark as completed when progress reaches 100', async () => {
      const completedEnrollment = {
        ...mockEnrollment,
        progress: 100,
        status: 'completed',
        completedAt: new Date(),
      };
      mockDb.limit.mockResolvedValueOnce([mockEnrollment]);
      mockDb.returning.mockResolvedValueOnce([completedEnrollment]);

      const result = await updateProgress(mockEnrollment.id, 100);
      expect(result.status).toBe('completed');
      expect(result.progress).toBe(100);
    });
  });
});
