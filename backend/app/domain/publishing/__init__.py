"""
Publishing Bounded Context

Aggregate Roots:
- EbookSubmission: Tracks the lifecycle of an indie author's ebook from draft
  through review to publication (draft -> submitted -> in_review -> approved -> published)
- AuthorProfile: Manages author identity verification, royalty rates, and payout history

Domain Events:
- EbookSubmitted, EbookReviewed, EbookPublished, EbookWithdrawn
- RoyaltyEarned, RoyaltyPaidOut
- AuthorVerified

Integration Events (published to other contexts):
- EbookPublished -> Cataloging (add to catalog)
- RoyaltyEarned -> Finance (track author earnings)
- RoyaltyPaidOut -> Finance (record payout via Stripe)
- AuthorVerified -> Notification (welcome verified author)
"""
