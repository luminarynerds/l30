import React from 'react'
import { render, fireEvent } from "@testing-library/react"
import { screen, waitFor } from "@testing-library/react"
import userEvent from '@testing-library/user-event'
import { CloseTodayButton } from '../CloseTodayButton'

// Mock the API call
jest.mock('../../../api/branch-api', () => ({
  createBranchClosure: jest.fn(),
}))

describe('ClosureTodayButton', () => {
  const mockOnSuccess = jest.fn()
  const mockOnError = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders the close today button', () => {
    render(
      <ClosureTodayButton
        branchId={1}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
      />
    )

    expect(screen.getByRole('button', { name: /close today/i })).toBeInTheDocument()
  })

  it('opens modal when button is clicked', async () => {
    const user = userEvent.setup()

    render(
      <ClosureTodayButton
        branchId={1}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
      />
    )

    const button = screen.getByRole('button', { name: /close today/i })
    await user.click(button)

    expect(screen.getByText(/close branch today/i)).toBeInTheDocument()
  })

  it('requires a reason to submit', async () => {
    const user = userEvent.setup()

    render(
      <ClosureTodayButton
        branchId={1}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
      />
    )

    const openButton = screen.getByRole('button', { name: /close today/i })
    await user.click(openButton)

    const submitButton = screen.getByRole('button', { name: /close today/i, hidden: true })
    expect(submitButton).toBeDisabled()
  })

  it('enables submit when reason is entered', async () => {
    const user = userEvent.setup()

    render(
      <ClosureTodayButton
        branchId={1}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
      />
    )

    const openButton = screen.getByRole('button', { name: /close today/i })
    await user.click(openButton)

    const reasonInput = screen.getByPlaceholderText(/reason for closure/i)
    await user.type(reasonInput, 'Emergency')

    // The submit button should now be enabled
    const submitButton = screen.getByRole('button', { name: /close today/i, hidden: true })
    expect(submitButton).not.toBeDisabled()
  })

  it('has checkboxes for notification options', async () => {
    const user = userEvent.setup()

    render(
      <ClosureTodayButton
        branchId={1}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
      />
    )

    const openButton = screen.getByRole('button', { name: /close today/i })
    await user.click(openButton)

    expect(
      screen.getByRole('checkbox', { name: /patrons and staff/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: /events/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: /external services/i })
    ).toBeInTheDocument()
  })

  it('closes modal on cancel', async () => {
    const user = userEvent.setup()

    render(
      <ClosureTodayButton
        branchId={1}
        onSuccess={mockOnSuccess}
        onError={mockOnError}
      />
    )

    const openButton = screen.getByRole('button', { name: /close today/i })
    await user.click(openButton)

    expect(screen.getByText(/close branch today/i)).toBeInTheDocument()

    const cancelButton = screen.getByRole('button', { name: /cancel/i })
    await user.click(cancelButton)

    expect(screen.queryByText(/close branch today/i)).not.toBeInTheDocument()
  })
})
