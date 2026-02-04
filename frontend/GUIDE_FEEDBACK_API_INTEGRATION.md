# Guide Feedback API Integration

## Overview
Successfully implemented backend API integration for the GuideFeedback component. The TODO comment at line 29 in `/opt/lsc/frontend/src/components/GuideFeedback.tsx` has been replaced with a complete API integration.

## Files Created

### 1. `/opt/lsc/frontend/src/services/guide-feedback-api.ts`
New API service file for handling guide feedback submissions.

**Key Features:**
- Type-safe TypeScript interfaces for feedback data
- `submitGuideFeedback()` function - Main function to submit feedback with helpful/not helpful rating and optional comments
- `recordGuideHelpful()` function - Alternative quick feedback endpoint without comments
- Proper error handling using the centralized API client
- Token management for authenticated requests
- JSDoc documentation for all exported functions

**Exported Functions:**
```typescript
export async function submitGuideFeedback(
  guideId: number,
  helpful: boolean,
  comment?: string
): Promise<GuideFeedbackResponse>

export async function recordGuideHelpful(
  guideId: number,
  wasHelpful: boolean
): Promise<{ status: string }>
```

**Type Definitions:**
- `FeedbackType` - Union type covering all feedback types: 'helpful' | 'not_helpful' | 'outdated' | 'broken_link' | 'suggestion' | 'content_request'
- `GuideFeedbackSubmit` - Request payload schema matching backend expectations
- `GuideFeedbackResponse` - Response payload with feedback ID and metadata

## Files Modified

### 2. `/opt/lsc/frontend/src/components/GuideFeedback.tsx`
Updated the feedback form component to integrate with the backend API.

**Changes Made:**
1. Added imports for API functions and error handling
2. Replaced TODO comment with actual implementation in `handleSubmit()` function
3. Added comprehensive error handling with user-friendly error messages
4. Added input validation for guide ID (string to number conversion)
5. Maintained backward compatibility with optional `onSubmitFeedback` callback
6. Preserved all existing UI behavior and styling

**Implementation Details:**
```typescript
// Key implementation
const handleSubmit = async () => {
  setIsSubmitting(true)
  try {
    // Convert and validate guideId
    const guideIdNum = parseInt(guideId, 10)
    if (isNaN(guideIdNum)) {
      toast.error('Invalid guide ID')
      return
    }

    // Submit to backend API
    await submitGuideFeedback(guideIdNum, helpful ?? false, comment || undefined)

    // Call optional callback and show success
    onSubmitFeedback?.(feedbackData)
    setSubmitted(true)
    toast.success('Thank you for your feedback!')

    // Reset after 3 seconds
    setTimeout(() => { /* reset state */ }, 3000)
  } catch (error) {
    // Comprehensive error handling with user-friendly messages
    let errorMessage = 'Failed to submit feedback'
    if (isApiError(error)) {
      errorMessage = error.detail || error.message || 'Failed to submit feedback'
    } else if (error instanceof Error) {
      errorMessage = error.message
    }
    toast.error(errorMessage)
    console.error('Error submitting feedback:', error)
  } finally {
    setIsSubmitting(false)
  }
}
```

## Backend API Endpoints

### POST /legal/feedback
**Request Body:**
```json
{
  "content_type": "guide",
  "content_id": 123,
  "feedback_type": "helpful" | "not_helpful",
  "was_helpful": true | false,
  "comments": "optional comment text"
}
```

**Response (201 Created):**
```json
{
  "id": 1,
  "content_type": "guide",
  "content_id": 123,
  "feedback_type": "helpful",
  "was_helpful": true,
  "comments": "optional comment text",
  "created_at": "2026-02-04T12:00:00Z"
}
```

**Endpoint Location:** `/opt/lsc/backend/app/api/v1/legal.py` (lines 1167-1179)

### POST /legal/guides/{guide_id}/helpful
**Query Parameters:**
- `was_helpful` (required): boolean - Whether the guide was helpful

**Response:**
```json
{
  "status": "recorded"
}
```

**Endpoint Location:** `/opt/lsc/backend/app/api/v1/legal.py` (lines 484-492)

## Integration Details

### API Client
Uses the centralized `fetchApi` utility from `/opt/lsc/frontend/src/lib/api-client.ts` which provides:
- Automatic JSON serialization/deserialization
- Bearer token authentication
- Consistent error handling
- HttpOnly cookie support

### Authentication
- Attempts to retrieve access token using `getAccessToken()` from `/opt/lsc/frontend/src/utils/tokenStore.ts`
- Tokens are optional - endpoints work without authentication for anonymous feedback
- Falls back gracefully if no token is available

### Error Handling
Comprehensive error handling at multiple levels:
1. **API Errors**: Catches network/API errors and extracts detail message from response
2. **Validation Errors**: Validates guide ID before submission
3. **User Feedback**: Shows user-friendly toast notifications with specific error messages
4. **Logging**: Logs errors to browser console for debugging
5. **State Management**: Properly resets loading state even on errors

## Testing the Integration

### Manual Testing Steps:
1. Navigate to a guide page with the GuideFeedback component
2. Click "Yes, helpful" or "Not helpful"
3. If not helpful, optionally add a comment
4. Click "Submit Feedback"
5. Verify success toast appears
6. Check backend database or logs to confirm feedback was recorded
7. Test error scenarios (network error, invalid guide ID)

### Expected Behavior:
- Success: Toast shows "Thank you for your feedback!" and component resets after 3 seconds
- Error: Toast shows specific error message from backend or fallback message
- Disabled state: Submit button shows "Submitting..." during request and is disabled

## Benefits of This Integration

1. **Data Persistence**: Feedback is now stored in the backend database
2. **Analytics**: Enables tracking of guide helpfulness over time
3. **Improvements**: Data can inform which guides need updates or clarification
4. **User Experience**: Proper error handling and feedback messages improve trust
5. **Type Safety**: TypeScript interfaces ensure consistency between frontend and backend
6. **Reusability**: API functions can be used by other components needing feedback functionality
7. **Maintainability**: Centralized API service follows the established pattern in codebase

## Dependencies
- React 18+ (already in project)
- react-hot-toast (already in project)
- TypeScript 5+ (already in project)
- Existing API client and utilities

No new dependencies were added.

## Notes
- The implementation supports both authenticated and anonymous feedback
- Guide ID is converted from string (prop) to number (API requirement)
- The optional `onSubmitFeedback` callback is still supported for backward compatibility
- All error messages are user-friendly and informative
- Component automatically resets 3 seconds after successful submission
