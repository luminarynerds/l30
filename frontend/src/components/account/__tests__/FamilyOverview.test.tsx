/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Tests for FamilyOverview component
 */

import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { FamilyOverview } from '../FamilyOverview';

// Mock fetch
global.fetch = jest.fn();

describe('FamilyOverview', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading state initially', () => {
    (global.fetch as jest.Mock).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<FamilyOverview />);
    expect(screen.getByText(/loading family information/i)).toBeInTheDocument();
  });

  it('renders household data when loaded', async () => {
    const mockData = {
      viewing_as_user_id: 1,
      viewing_as_name: 'John Doe',
      relationship: 'parent',
      household_id: 1,
      household_members: [
        {
          id: 1,
          first_name: 'John',
          last_name: 'Doe',
          email: 'john@example.com',
          relationship: 'parent',
          link_status: 'approved',
          linked_at: '2024-01-01',
        },
        {
          id: 2,
          first_name: 'Jane',
          last_name: 'Doe',
          email: 'jane@example.com',
          relationship: 'child',
          link_status: 'approved',
          linked_at: '2024-01-02',
        },
      ],
      pending_requests: [],
      holds: [],
      checkouts: [],
      fines: [],
      total_holds: 0,
      total_checkouts: 0,
      total_fines_amount: 0,
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    render(<FamilyOverview />);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    });
  });

  it('renders error state on fetch failure', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      json: async () => ({ detail: 'Error loading data' }),
    });

    render(<FamilyOverview />);

    await waitFor(() => {
      expect(screen.getByText(/failed to load household data/i)).toBeInTheDocument();
    });
  });

  it('shows link request form for children', async () => {
    const mockData = {
      viewing_as_user_id: 2,
      viewing_as_name: 'Jane Doe',
      relationship: 'self',
      household_id: null,
      household_members: [],
      pending_requests: [],
      holds: [],
      checkouts: [],
      fines: [],
      total_holds: 0,
      total_checkouts: 0,
      total_fines_amount: 0,
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    render(<FamilyOverview />);

    await waitFor(() => {
      expect(screen.getByText(/Get Started with Family Linking/i)).toBeInTheDocument();
      expect(screen.getByText(/Request Family Link/i)).toBeInTheDocument();
    });
  });

  it('displays aggregated household stats when linked', async () => {
    const mockData = {
      viewing_as_user_id: 1,
      viewing_as_name: 'John Doe',
      relationship: 'parent',
      household_id: 1,
      household_members: [
        {
          id: 1,
          first_name: 'John',
          last_name: 'Doe',
          email: 'john@example.com',
          relationship: 'parent',
          link_status: 'approved',
        },
        {
          id: 2,
          first_name: 'Jane',
          last_name: 'Doe',
          email: 'jane@example.com',
          relationship: 'child',
          link_status: 'approved',
        },
      ],
      pending_requests: [],
      holds: [],
      checkouts: [],
      fines: [],
      total_holds: 3,
      total_checkouts: 5,
      total_fines_amount: 12.5,
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    render(<FamilyOverview />);

    await waitFor(() => {
      expect(screen.getByText('3')).toBeInTheDocument(); // total holds
      expect(screen.getByText('5')).toBeInTheDocument(); // total checkouts
      expect(screen.getByText(/\$12\.50/)).toBeInTheDocument(); // total fines
    });
  });

  it('displays pending requests for parents', async () => {
    const mockData = {
      viewing_as_user_id: 1,
      viewing_as_name: 'John Doe',
      relationship: 'parent',
      household_id: 1,
      household_members: [],
      pending_requests: [
        {
          id: 1,
          requester_name: 'Jane Doe',
          message: 'Please link me',
          created_at: '2024-01-01T00:00:00Z',
          status: 'pending',
        },
      ],
      holds: [],
      checkouts: [],
      fines: [],
      total_holds: 0,
      total_checkouts: 0,
      total_fines_amount: 0,
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    render(<FamilyOverview />);

    await waitFor(() => {
      expect(screen.getByText(/Pending Link Requests/i)).toBeInTheDocument();
    });
  });

  it('calls onClose when close button is clicked', async () => {
    const mockData = {
      viewing_as_user_id: 1,
      viewing_as_name: 'John Doe',
      relationship: 'parent',
      household_id: 1,
      household_members: [],
      pending_requests: [],
      holds: [],
      checkouts: [],
      fines: [],
      total_holds: 0,
      total_checkouts: 0,
      total_fines_amount: 0,
    };

    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => mockData,
    });

    const onClose = jest.fn();
    render(<FamilyOverview onClose={onClose} />);

    await waitFor(() => {
      fireEvent.click(screen.getByText('Close'));
      expect(onClose).toHaveBeenCalled();
    });
  });
});
