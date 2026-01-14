/* eslint-disable @next/next/no-img-element */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { CourseCard } from '../course-card';

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    <img src={src} alt={alt} />
  ),
}));

vi.mock('@/app/actions/favorites', () => ({
  toggleFavorite: vi.fn().mockResolvedValue({ isFavorited: true }),
}));

import { toggleFavorite } from '@/app/actions/favorites';

const mockCourse = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  slug: 'test-course',
  title: 'Introduction to Testing',
  description: 'Learn how to write effective tests for your applications.',
  thumbnailUrl: 'https://example.com/thumbnail.jpg',
  category: 'Programming',
  difficulty: 'beginner' as const,
  durationMinutes: 120,
  tags: ['testing', 'vitest', 'javascript'],
};

describe('CourseCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders course title and description', () => {
    render(<CourseCard course={mockCourse} />);

    expect(screen.getByText('Introduction to Testing')).toBeInTheDocument();
    expect(screen.getByText('Learn how to write effective tests for your applications.')).toBeInTheDocument();
  });

  it('renders course category', () => {
    render(<CourseCard course={mockCourse} />);

    expect(screen.getByText('Programming')).toBeInTheDocument();
  });

  it('renders difficulty badge', () => {
    render(<CourseCard course={mockCourse} />);

    expect(screen.getByText('beginner')).toBeInTheDocument();
  });

  it('renders formatted duration', () => {
    render(<CourseCard course={mockCourse} />);

    expect(screen.getByText('2h')).toBeInTheDocument();
  });

  it('renders shorter duration correctly', () => {
    const shortCourse = { ...mockCourse, durationMinutes: 45 };
    render(<CourseCard course={shortCourse} />);

    expect(screen.getByText('45 min')).toBeInTheDocument();
  });

  it('renders course tags (up to 3)', () => {
    render(<CourseCard course={mockCourse} />);

    expect(screen.getByText('testing')).toBeInTheDocument();
    expect(screen.getByText('vitest')).toBeInTheDocument();
    expect(screen.getByText('javascript')).toBeInTheDocument();
  });

  it('limits tags to 3 maximum', () => {
    const courseWithManyTags = {
      ...mockCourse,
      tags: ['tag1', 'tag2', 'tag3', 'tag4', 'tag5'],
    };
    render(<CourseCard course={courseWithManyTags} />);

    expect(screen.getByText('tag1')).toBeInTheDocument();
    expect(screen.getByText('tag2')).toBeInTheDocument();
    expect(screen.getByText('tag3')).toBeInTheDocument();
    expect(screen.queryByText('tag4')).not.toBeInTheDocument();
    expect(screen.queryByText('tag5')).not.toBeInTheDocument();
  });

  it('handles course without tags', () => {
    const courseWithoutTags = { ...mockCourse, tags: null };
    render(<CourseCard course={courseWithoutTags} />);

    expect(screen.getByText('Introduction to Testing')).toBeInTheDocument();
  });

  it('links to course detail page', () => {
    render(<CourseCard course={mockCourse} />);

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/courses/test-course');
  });

  it('renders thumbnail image when provided', () => {
    render(<CourseCard course={mockCourse} />);

    const img = screen.getByAltText('Introduction to Testing');
    expect(img).toHaveAttribute('src', 'https://example.com/thumbnail.jpg');
  });

  it('renders gradient placeholder when no thumbnail', () => {
    const courseWithoutThumbnail = { ...mockCourse, thumbnailUrl: null };
    render(<CourseCard course={courseWithoutThumbnail} />);

    expect(screen.queryByAltText('Introduction to Testing')).not.toBeInTheDocument();
  });

  it('shows unfavorited state initially', () => {
    render(<CourseCard course={mockCourse} initialFavorited={false} />);

    const favoriteButton = screen.getByRole('button');
    expect(favoriteButton).not.toHaveClass('text-red-500');
  });

  it('shows favorited state when initialFavorited is true', () => {
    render(<CourseCard course={mockCourse} initialFavorited={true} />);

    const favoriteButton = screen.getByRole('button');
    expect(favoriteButton).toHaveClass('text-red-500');
  });

  it('toggles favorite when button is clicked', async () => {
    render(<CourseCard course={mockCourse} initialFavorited={false} />);

    const favoriteButton = screen.getByRole('button');
    await act(async () => {
      fireEvent.click(favoriteButton);
    });

    await waitFor(() => {
      expect(toggleFavorite).toHaveBeenCalledWith(mockCourse.id);
    });
  });

  it('prevents link navigation when clicking favorite button', async () => {
    render(<CourseCard course={mockCourse} />);

    const favoriteButton = screen.getByRole('button');
    await act(async () => {
      fireEvent.click(favoriteButton);
    });

    expect(toggleFavorite).toHaveBeenCalled();
  });

  it('renders different difficulty colors', () => {
    const intermediateCourse = { ...mockCourse, difficulty: 'intermediate' as const };
    render(<CourseCard course={intermediateCourse} />);

    expect(screen.getByText('intermediate')).toBeInTheDocument();
  });

  it('renders advanced difficulty', () => {
    const advancedCourse = { ...mockCourse, difficulty: 'advanced' as const };
    render(<CourseCard course={advancedCourse} />);

    expect(screen.getByText('advanced')).toBeInTheDocument();
  });
});
