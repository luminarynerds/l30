import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { mockSupabase } = vi.hoisted(() => {
  return {
    mockSupabase: {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: '123e4567-e89b-12d3-a456-426614174000' } },
          error: null,
        }),
      },
    },
  };
});

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn().mockResolvedValue(mockSupabase),
}));

vi.mock('@/lib/constants', () => ({
  DEV_USER_ID: 'dev-user-id-123',
}));

import { requireUser, getOptionalUser, AuthenticationError, AuthorizationError } from '@/lib/auth';

const mockUser = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  email: 'test@example.com',
  name: 'Test User',
};

describe('auth utilities', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv };
    delete process.env.DEV_USER_ID;
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: mockUser.id, email: mockUser.email } },
      error: null,
    });
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('AuthenticationError', () => {
    it('should have correct name and message', () => {
      const error = new AuthenticationError();
      expect(error.name).toBe('AuthenticationError');
      expect(error.message).toBe('Authentication required');
    });

    it('should accept custom message', () => {
      const error = new AuthenticationError('Custom message');
      expect(error.message).toBe('Custom message');
    });
  });

  describe('AuthorizationError', () => {
    it('should have correct name and message', () => {
      const error = new AuthorizationError();
      expect(error.name).toBe('AuthorizationError');
      expect(error.message).toBe('Insufficient permissions');
    });

    it('should accept custom message', () => {
      const error = new AuthorizationError('Not allowed');
      expect(error.message).toBe('Not allowed');
    });
  });

  describe('requireUser', () => {
    it('should return user when authenticated', async () => {
      const result = await requireUser();
      expect(result).toEqual({ id: mockUser.id });
    });

    it('should throw AuthenticationError when not authenticated', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      await expect(requireUser()).rejects.toThrow(AuthenticationError);
    });

    it('should return dev user in development mode when DEV_USER_ID is set', async () => {
      process.env.NODE_ENV = 'development';
      process.env.DEV_USER_ID = 'dev-user-id-123';

      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      const result = await requireUser();
      expect(result).toEqual({ id: 'dev-user-id-123' });
    });

    it('should not use dev user in production even if DEV_USER_ID is set', async () => {
      process.env.NODE_ENV = 'production';
      process.env.DEV_USER_ID = 'dev-user-id-123';

      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      await expect(requireUser()).rejects.toThrow(AuthenticationError);
    });
  });

  describe('getOptionalUser', () => {
    it('should return user when authenticated', async () => {
      const result = await getOptionalUser();
      expect(result).toEqual({ id: mockUser.id });
    });

    it('should return null when not authenticated', async () => {
      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      const result = await getOptionalUser();
      expect(result).toBeNull();
    });

    it('should return dev user in development mode when DEV_USER_ID is set', async () => {
      process.env.NODE_ENV = 'development';
      process.env.DEV_USER_ID = 'dev-user-id-123';

      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      const result = await getOptionalUser();
      expect(result).toEqual({ id: 'dev-user-id-123' });
    });

    it('should return null in production when not authenticated', async () => {
      process.env.NODE_ENV = 'production';
      process.env.DEV_USER_ID = 'dev-user-id-123';

      mockSupabase.auth.getUser.mockResolvedValueOnce({
        data: { user: null },
        error: null,
      });

      const result = await getOptionalUser();
      expect(result).toBeNull();
    });
  });
});
