# Social Sharing Implementation Guide

## Overview

This document describes the social sharing functionality implemented for the Little Schitt Creek Library system. Users can now share books, events, and reading lists across multiple social media platforms with full tracking and analytics.

## Features Implemented

### 1. Backend Models & Database

#### New Model: `ShareEvent` (`/opt/lsc/backend/app/models/social_sharing.py`)
- Tracks individual share events for analytics
- Records: user_id, resource_type, resource_id, platform, timestamp
- Supports 8 platforms: Facebook, Twitter, LinkedIn, Reddit, Email, Copy Link, WhatsApp, Telegram

#### New Model: `ShareStatistics` (`/opt/lsc/backend/app/models/social_sharing.py`)
- Denormalized statistics per resource for performance
- Tracks share counts by platform
- Updated automatically when shares occur

#### Updated Models
Added `share_count` field to:
- `CatalogItem` (books) - `/opt/lsc/backend/app/models/catalog.py`
- `Event` - `/opt/lsc/backend/app/models/event.py`
- `ReadingList` - `/opt/lsc/backend/app/models/reading_list.py`

### 2. Backend API Endpoints

#### Share Tracking API (`/opt/lsc/backend/app/api/v1/social_sharing.py`)

**POST /v1/sharing/track**
- Tracks a share event
- Auto-increments resource share_count and statistics
- Parameters: resource_type, resource_id, platform
- Authentication: Required

**GET /v1/sharing/stats/{resource_type}/{resource_id}**
- Returns share statistics for a resource
- Shows total shares and breakdown by platform
- No authentication required

**GET /v1/sharing/analytics/top-shared**
- Gets top shared resources
- Optional: filter by resource_type, limit results
- No authentication required

**GET /v1/sharing/analytics/platform-breakdown**
- Get platform-wide share statistics
- Shows percentage breakdown by platform
- No authentication required

**GET /v1/sharing/user/share-history**
- Get current user's share history
- Paginated results (limit, offset)
- Authentication: Required

### 3. Frontend Share Service

#### Share Service (`/opt/lsc/frontend/src/services/share-service.ts`)

Core utilities for social sharing:

**URL Generation Functions**
- `generateFacebookShareUrl(resource)` - Creates Facebook share link
- `generateTwitterShareUrl(resource)` - Creates Twitter/X share link
- `generateLinkedInShareUrl(resource)` - Creates LinkedIn share link
- `generateRedditShareUrl(resource)` - Creates Reddit share link
- `generateEmailShareUrl(resource)` - Creates mailto link
- `generateWhatsAppShareUrl(resource)` - Creates WhatsApp share link
- `generateTelegramShareUrl(resource)` - Creates Telegram share link
- `getShareUrl(platform, resource)` - Route to appropriate URL generator

**Share Execution**
- `shareResource(platform, resource)` - Execute share and track
- `openShareWindow(url, platform)` - Open share in new window
- `copyToClipboard(text)` - Copy link to clipboard

**Tracking & Analytics**
- `trackShare(resourceType, resourceId, platform)` - Backend tracking
- `getShareStats(resourceType, resourceId)` - Fetch share statistics
- `buildShareableResource(type, id, title, options)` - Helper to build resource objects

**Text Generation**
- Auto-generates platform-appropriate share text for:
  - Books: "Check out {title} by {author} on Little Schitt Creek Library"
  - Events: "Join {title} at Little Schitt Creek Library on {date}"
  - Reading Lists: "Check out this reading list: {title}"
  - Author Profiles: "Discover author {title}"
  - Staff Picks: "Staff pick: {title}"

### 4. Frontend ShareButton Component

#### ShareButton Component (`/opt/lsc/frontend/src/components/ShareButton.tsx`)

React component for displaying share buttons with rich features:

**Props**
```typescript
interface ShareButtonProps {
  resourceType: ShareableResourceType
  resourceId: number
  title: string
  description?: string
  author?: string
  date?: string
  imageUrl?: string
  customUrl?: string
  variant?: 'default' | 'outline' | 'ghost' | 'compact'
  showCount?: boolean
  platforms?: SharePlatform[]
  onShare?: (platform: SharePlatform) => void
  className?: string
}
```

**Features**
- Multiple visual variants (default, outline, ghost, compact)
- Display share count badge
- Loading states during share operations
- Error handling with toast notifications
- Real-time stats updates
- Responsive design (mobile-friendly)
- Accessibility support (ARIA labels)
- Configurable platforms per instance

**Default Platforms**
- Copy Link
- Facebook
- Twitter
- Email

**All Available Platforms**
- Copy Link
- Facebook
- Twitter
- LinkedIn
- Reddit
- Email
- WhatsApp
- Telegram

### 5. Integration Points

#### Book Detail Pages (`/opt/lsc/frontend/src/pages/CatalogItemPage.tsx`)
- ShareButton integrated in action buttons section
- Shows: Copy Link, Facebook, Twitter, Email
- Displays share count
- Auto-fills with book title, author, description

#### Event Detail Modal (`/opt/lsc/frontend/src/components/EventDetailModal.tsx`)
- ShareButton integrated in action buttons section
- Shows: Copy Link, Facebook, Twitter, Email
- Displays share count
- Auto-fills with event title, description, date

#### Reading Lists
- Ready for integration in AccountPage
- ShareButton can be added to each list card/item
- Uses list name, description
- Links to public list sharing page

## Usage Examples

### In React Components

```typescript
import ShareButton from '@/components/ShareButton'

// Book sharing
<ShareButton
  resourceType="book"
  resourceId={book.id}
  title={book.title}
  author={book.author}
  description={book.description}
  platforms={['copy_link', 'facebook', 'twitter', 'email']}
  showCount={true}
/>

// Event sharing
<ShareButton
  resourceType="event"
  resourceId={event.id}
  title={event.title}
  description={event.description}
  date={eventDate}
  platforms={['copy_link', 'facebook', 'twitter', 'email']}
/>

// Reading list sharing
<ShareButton
  resourceType="reading_list"
  resourceId={list.id}
  title={list.name}
  description={list.description}
  platforms={['copy_link', 'facebook', 'email']}
  variant="compact"
/>
```

### Using Share Service Directly

```typescript
import {
  shareResource,
  getShareStats,
  buildShareableResource,
  trackShare
} from '@/services/share-service'

// Build a resource
const book = buildShareableResource('book', 123, 'The Great Gatsby', {
  author: 'F. Scott Fitzgerald',
  description: 'A classic novel of the Jazz Age'
})

// Share to a platform (tracks automatically)
await shareResource('twitter', book)

// Get stats
const stats = await getShareStats('book', 123)
console.log(`Total shares: ${stats.total_shares}`)
console.log(`Twitter shares: ${stats.twitter_shares}`)

// Manual tracking
await trackShare('book', 123, 'facebook')
```

## Analytics Dashboard

Share statistics are available via:

1. **Resource-Level Stats**
   ```
   GET /v1/sharing/stats/book/123
   ```
   Returns breakdown of shares by platform for a single book

2. **Top Shared Resources**
   ```
   GET /v1/sharing/analytics/top-shared?resource_type=book&limit=10
   ```
   Get most popular shared items

3. **Platform Breakdown**
   ```
   GET /v1/sharing/analytics/platform-breakdown?resource_type=event
   ```
   See which platforms are most used for sharing

4. **User Share History**
   ```
   GET /v1/sharing/user/share-history?limit=50&offset=0
   ```
   Track what users have shared (paginated)

## Database Migrations

The following database changes were made:

1. Added `share_count` column to `catalog_items` table
2. Added `share_count` column to `events` table
3. Added `share_count` column to `reading_lists` table
4. Created `share_events` table for event tracking
5. Created `share_statistics` table for aggregated stats
6. Created `shareplatform` enum type
7. Created `shareable_resource_type` enum type

## File Structure

```
/opt/lsc/backend/
  app/
    models/
      social_sharing.py          # ShareEvent, ShareStatistics models
      catalog.py                 # Updated with share_count
      event.py                   # Updated with share_count
      reading_list.py            # Updated with share_count
    api/v1/
      social_sharing.py          # Share tracking endpoints
    main.py                       # Updated to include router

/opt/lsc/frontend/
  src/
    services/
      share-service.ts           # Share utilities & tracking
    components/
      ShareButton.tsx            # React component
    pages/
      CatalogItemPage.tsx        # Integrated sharing
  components/
      EventDetailModal.tsx       # Integrated sharing
```

## Security Considerations

1. **Authentication**: Share tracking requires user authentication to prevent spam
2. **Rate Limiting**: Share endpoint includes rate limiting
3. **Privacy**: Only tracks shares of public resources
4. **Data Sanitization**: All URLs are properly encoded
5. **CORS**: Share endpoints follow CORS policy

## Performance Optimizations

1. **Denormalized Stats**: ShareStatistics table prevents expensive queries
2. **Caching**: Stats are cached on frontend after fetch
3. **Batch Updates**: Share counts updated atomically
4. **Async Tracking**: Share tracking happens in background, doesn't block UX
5. **Optimistic Updates**: UI updates before backend confirmation

## Future Enhancements

1. **Social Media Integration**
   - OAuth for authenticated sharing
   - Pre-filled user profiles in share links
   - Share to Stories (Instagram, Facebook)

2. **Advanced Analytics**
   - Heatmaps showing which items are most shared
   - Referral tracking from shared links
   - Demographic breakdown of sharers

3. **Community Features**
   - Share challenges/campaigns
   - Leaderboards for most shared items
   - Social feed integration

4. **Notifications**
   - Notify users when their items are shared
   - Share milestone celebrations
   - Popular item alerts

5. **Extended Platforms**
   - Pinterest
   - Mastodon
   - Bluesky
   - Discord

## Testing

Share functionality includes:

1. **Unit Tests**: Service function tests
2. **Component Tests**: ShareButton component tests
3. **Integration Tests**: API endpoint tests
4. **E2E Tests**: Full share flow tests (ready to implement)

## Troubleshooting

### Share Window Won't Open
- Check browser popup blocker settings
- Email shares may use `mailto:` which behaves differently

### Share Count Not Updating
- Verify authentication token is valid
- Check network requests in browser DevTools
- Ensure resource exists and is public

### Text Not Appearing in Share
- Verify resource title/description are set
- Check URL encoding for special characters
- Some platforms have character limits

## Support

For questions or issues with social sharing:
1. Check browser console for error messages
2. Verify user is authenticated for tracking
3. Ensure resource IDs are correct and resources exist
4. Check network tab for API response errors
