/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Error Handling Examples
 *
 * Real-world examples of using the improved error handling system.
 * Copy and adapt these patterns for your own components.
 */

import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ErrorAlert } from '@/components/ui/ErrorAlert'
import { NetworkError } from '@/components/ui/NetworkError'
import { toastError, toastSuccess, toastPromise } from '@/utils/toast-helpers'
import {
  isNetworkError,
  isAuthError,
  getUserMessage,
  retryRequest,
} from '@/lib/api-client'
import { useConfirmedAction } from '@/hooks/useConfirmedAction'

// ============================================================================
// Example 1: Data Loading with Error Handling
// ============================================================================

export function DataLoadingExample() {
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ['items'],
    queryFn: fetchItems,
    retry: false, // We'll handle retries manually
  })

  if (isLoading) {
    return <div>Loading...</div>
  }

  if (error) {
    // Handle network errors with NetworkError component
    if (isNetworkError(error)) {
      return (
        <NetworkError
          type="offline"
          variant="inline"
          onRetry={refetch}
        />
      )
    }

    // Handle auth errors by redirecting
    if (isAuthError(error)) {
      return (
        <ErrorAlert
          title="Please sign in"
          message="You need to be signed in to view this content."
          variant="warning"
          onAction={() => window.location.href = '/login'}
          actionText="Sign in"
        />
      )
    }

    // Generic error with retry
    return (
      <ErrorAlert
        title="Couldn't load items"
        message={getUserMessage(error)}
        variant="error"
        onRetry={refetch}
        showSupport={true}
      />
    )
  }

  return (
    <div>
      {data.map(item => (
        <div key={item.id}>{item.name}</div>
      ))}
    </div>
  )
}

// ============================================================================
// Example 2: Form Submission with Validation Errors
// ============================================================================

interface FormErrors {
  email?: string
  password?: string
}

export function FormSubmissionExample() {
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState<FormErrors>({})
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    try {
      await toastPromise(
        submitForm(formData),
        {
          loading: 'Signing you in...',
          success: 'Welcome back!',
          error: 'Could not sign you in'
        }
      )
      navigate('/account')
    } catch (error) {
      // Handle validation errors (400)
      if (isApiError(error) && error.status === 400) {
        const validationErrors = parseValidationErrors(error)
        setErrors(validationErrors)
        return
      }

      // Handle auth errors
      if (isApiError(error) && error.status === 401) {
        toastError.authFailed()
        return
      }

      // Handle rate limiting
      if (isApiError(error) && error.status === 429) {
        toastError.rateLimited()
        return
      }

      // Generic error
      toastError.fromApiError(error)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? 'email-error' : undefined}
        />
        {errors.email && (
          <ErrorAlertCompact
            message={errors.email}
            variant="error"
          />
        )}
      </div>

      <div>
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={formData.password}
          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? 'password-error' : undefined}
        />
        {errors.password && (
          <ErrorAlertCompact
            message={errors.password}
            variant="error"
          />
        )}
      </div>

      <button type="submit">Sign In</button>
    </form>
  )
}

// ============================================================================
// Example 3: Mutation with Optimistic Updates
// ============================================================================

export function MutationExample() {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: updateItem,
    onMutate: async (newData) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['items'] })

      // Snapshot previous value
      const previousItems = queryClient.getQueryData(['items'])

      // Optimistically update
      queryClient.setQueryData(['items'], (old) => {
        return old.map(item =>
          item.id === newData.id ? { ...item, ...newData } : item
        )
      })

      return { previousItems }
    },
    onError: (error, variables, context) => {
      // Rollback on error
      if (context?.previousItems) {
        queryClient.setQueryData(['items'], context.previousItems)
      }

      // Show appropriate error
      if (isNetworkError(error)) {
        toastError.network()
      } else {
        toastError.updateFailed(getUserMessage(error))
      }
    },
    onSuccess: () => {
      toastSuccess.updated()
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['items'] })
    },
  })

  const handleUpdate = (id: string, data: object) => {
    mutation.mutate({ id, ...data })
  }

  return (
    <div>
      {/* Your UI */}
    </div>
  )
}

// ============================================================================
// Example 4: Delete with Confirmation
// ============================================================================

export function DeleteExample({ itemId }: { itemId: string }) {
  const { executeWithConfirmation, isLoading } = useConfirmedAction()
  const queryClient = useQueryClient()

  const handleDelete = async () => {
    try {
      await executeWithConfirmation(
        async () => {
          await deleteItem(itemId)
          queryClient.invalidateQueries({ queryKey: ['items'] })
        },
        {
          title: 'Delete this item?',
          message: 'This action cannot be undone. The item will be permanently removed.',
          confirmText: 'Yes, delete it',
          cancelText: 'Keep it',
          type: 'destructive',
          isDangerous: true,
        }
      )

      toastSuccess.deleted()
    } catch (error) {
      // Don't show error if user just cancelled
      if (error?.name === 'ConfirmationCancelledError') {
        return
      }

      toastError.deleteFailed()
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={isLoading}
      className="bg-red-600 text-white px-4 py-2 rounded"
    >
      {isLoading ? 'Deleting...' : 'Delete'}
    </button>
  )
}

// ============================================================================
// Example 5: Retry with Exponential Backoff
// ============================================================================

export function RetryExample() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [isLoading, setIsLoading] = useState(false)

  const loadData = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const result = await retryRequest(
        () => fetchApi('/api/data'),
        {
          maxRetries: 3,
          baseDelay: 1000,
          maxDelay: 10000,
        }
      )
      setData(result)
    } catch (err) {
      setError(err)
      toastError.fromApiError(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  if (isLoading) {
    return <div>Loading...</div>
  }

  if (error) {
    return (
      <ErrorAlert
        title="Couldn't load data"
        message={getUserMessage(error)}
        variant="error"
        onRetry={loadData}
      />
    )
  }

  return <div>{/* Render data */}</div>
}

// ============================================================================
// Example 6: Offline Detection with Banner
// ============================================================================

export function AppWithOfflineDetection() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return (
    <div>
      {isOffline && (
        <NetworkError
          type="offline"
          variant="banner"
          autoRetry={true}
        />
      )}

      {/* Rest of app */}
    </div>
  )
}

// ============================================================================
// Example 7: Page-Level Error State
// ============================================================================

export function PageWithErrorState() {
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ['page-data'],
    queryFn: fetchPageData,
  })

  if (isLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div>Loading...</div>
      </div>
    )
  }

  if (error) {
    // Full-page network error
    if (isNetworkError(error)) {
      return (
        <NetworkError
          type="offline"
          variant="page"
          onRetry={refetch}
        />
      )
    }

    // Full-page generic error
    return (
      <div className="min-h-[50vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <ErrorAlert
            title="Couldn't load this page"
            message={getUserMessage(error)}
            variant="error"
            onRetry={refetch}
            onAction={() => window.history.back()}
            actionText="Go back"
            showSupport={true}
          />
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Render page content */}
    </div>
  )
}

// ============================================================================
// Example 8: Multiple Related Requests with Error Aggregation
// ============================================================================

export function MultipleRequestsExample() {
  const [errors, setErrors] = useState<string[]>([])

  const loadAllData = async () => {
    setErrors([])
    const errorList: string[] = []

    try {
      await Promise.all([
        fetchUserData().catch(err => {
          errorList.push(`User data: ${getUserMessage(err)}`)
        }),
        fetchPreferences().catch(err => {
          errorList.push(`Preferences: ${getUserMessage(err)}`)
        }),
        fetchHistory().catch(err => {
          errorList.push(`History: ${getUserMessage(err)}`)
        }),
      ])

      if (errorList.length > 0) {
        setErrors(errorList)
      }
    } catch (error) {
      toastError.loadFailed()
    }
  }

  useEffect(() => {
    loadAllData()
  }, [])

  if (errors.length > 0) {
    return (
      <ErrorAlert
        title="Some data couldn't be loaded"
        message={
          <ul className="list-disc list-inside space-y-1">
            {errors.map((error, index) => (
              <li key={index}>{error}</li>
            ))}
          </ul>
        }
        variant="warning"
        onRetry={loadAllData}
      />
    )
  }

  return <div>{/* Render data */}</div>
}

// ============================================================================
// Example 9: Search with No Results vs Error
// ============================================================================

export function SearchExample() {
  const [query, setQuery] = useState('')
  const { data, error, isLoading } = useQuery({
    queryKey: ['search', query],
    queryFn: () => searchItems(query),
    enabled: query.length > 0,
  })

  if (error) {
    return (
      <ErrorAlert
        title="Search failed"
        message={getUserMessage(error)}
        variant="error"
        onRetry={() => refetch()}
      />
    )
  }

  if (isLoading) {
    return <div>Searching...</div>
  }

  // No results (not an error!)
  if (data && data.length === 0) {
    return (
      <div className="text-center py-12">
        <h3 className="text-xl font-semibold mb-2">No results found</h3>
        <p className="text-gray-600">
          Try different keywords or browse our catalog.
        </p>
      </div>
    )
  }

  return (
    <div>
      {data?.map(item => (
        <div key={item.id}>{item.name}</div>
      ))}
    </div>
  )
}

// ============================================================================
// Example 10: File Upload with Progress and Error Handling
// ============================================================================

export function FileUploadExample() {
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadError, setUploadError] = useState<unknown>(null)

  const handleFileUpload = async (file: File) => {
    setUploadError(null)
    setUploadProgress(0)

    const toastId = toastLoading.start('Uploading file...')

    try {
      await uploadFile(file, {
        onProgress: (progress) => {
          setUploadProgress(progress)
        }
      })

      toastLoading.success(toastId, 'File uploaded successfully!')
    } catch (error) {
      setUploadError(error)
      toastLoading.error(toastId, getUserMessage(error))
    }
  }

  if (uploadError) {
    return (
      <ErrorAlert
        title="Upload failed"
        message={getUserMessage(uploadError)}
        variant="error"
        onRetry={() => handleFileUpload(lastFile)}
        dismissible={true}
        onDismiss={() => setUploadError(null)}
      />
    )
  }

  return (
    <div>
      {/* File upload UI */}
      {uploadProgress > 0 && (
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Helper Functions (for examples)
// ============================================================================

async function fetchItems() {
  // Implementation
}

async function fetchPageData() {
  // Implementation
}

async function submitForm(data: unknown) {
  // Implementation
}

async function updateItem(data: unknown) {
  // Implementation
}

async function deleteItem(id: string) {
  // Implementation
}

async function searchItems(query: string) {
  // Implementation
}

async function uploadFile(file: File, options: { onProgress: (progress: number) => void }) {
  // Implementation
}

function parseValidationErrors(error: unknown): FormErrors {
  // Parse error response and return field-specific errors
  return {}
}

async function fetchUserData() {
  // Implementation
}

async function fetchPreferences() {
  // Implementation
}

async function fetchHistory() {
  // Implementation
}
