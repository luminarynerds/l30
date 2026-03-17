// ==================== Content Domain APIs ====================
// APIs for content management including indie authors, reading programs, gamification, and social sharing

export * from './indie-api'
export * from './reading-gamification-api'
export * from './reading-minutes-api'
export * from './reading-lists-public-api'
export * from './reading-programs-api'
export * from './staff-picks-api'
export * from './review-response-api'
export * from './social-sharing-api'
export * from './sharing-analytics-api'
export * from './book-clubs-api'
export * from './book-challenges-api'
export * from './collections-api'
export * from './streaming-api'
export * from './indie-audiobook-api'
export * from './download-tracking-api'
export * from './contentFlagService'
export * from './procurement-api'

// ==================== Conflict Resolutions ====================
// Resolve duplicate exports between content API files

// LeaderboardEntry, getReadingLeaderboard: reading-gamification-api vs reading-minutes-api
export { type LeaderboardEntry, getReadingLeaderboard } from './reading-gamification-api'

// PlatformBreakdown: social-sharing-api vs sharing-analytics-api
export { type PlatformBreakdown } from './social-sharing-api'

// ContentRating, FileUploadResponse, WaitlistResponse: indie-api vs indie-audiobook-api
export { type ContentRating, type FileUploadResponse, type WaitlistResponse } from './indie-api'

// formatDuration: streaming-api vs indie-audiobook-api
export { formatDuration } from './streaming-api'
