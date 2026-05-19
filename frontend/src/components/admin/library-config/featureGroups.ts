/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Single source of truth for the Organization Features admin toggle UI.
 * Backend enforcement lives in backend/app/api/v1/feature_guards.py.
 */

export interface FeatureToggleConfig {
  key: string
  label: string
  description: string
}

export interface FeatureGroup {
  id: string
  title: string
  toggles: readonly FeatureToggleConfig[]
}

export const FEATURE_GROUPS: readonly FeatureGroup[] = [
  {
    id: 'patron-experience',
    title: 'Patron Experience',
    toggles: [
      { key: 'patron_portal_enabled', label: 'Patron Portal', description: 'Self-service patron account portal' },
      { key: 'self_checkout_enabled', label: 'Self-Checkout', description: 'Patron self-checkout kiosk support' },
      { key: 'parent_onboarding_enabled', label: 'Parent Onboarding', description: 'Wizard for parents to set up child accounts' },
      { key: 'faq_chatbot_enabled', label: 'FAQ Chatbot', description: 'Patron-facing knowledge base chat' },
      { key: 'ai_tools_enabled', label: 'AI Tools', description: 'AI tools hub and patron AI chat' },
    ],
  },
  {
    id: 'reading-engagement',
    title: 'Reading & Engagement',
    toggles: [
      { key: 'reading_shelf_enabled', label: 'Reading Shelf', description: 'Reading status, progress, and activity tracking' },
      { key: 'reading_goals_enabled', label: 'Reading Goals', description: 'Daily reading-time goals and streaks' },
      { key: 'reading_programs_enabled', label: 'Reading Programs', description: 'Summer reading, challenges, certificates' },
      { key: 'shelf_data_export_enabled', label: 'Shelf Data Export', description: 'Patrons can export their reading history' },
      { key: 'gamification_enabled', label: 'Gamification', description: 'Badges, points, and achievements' },
      { key: 'book_clubs_enabled', label: 'Book Clubs', description: 'Book club management and discussion' },
      { key: 'ama_enabled', label: 'Author AMAs', description: 'Author AMA sessions and Q&A' },
    ],
  },
  {
    id: 'discovery-collections',
    title: 'Discovery & Collections',
    toggles: [
      { key: 'collection_management_enabled', label: 'Collection Management', description: 'Curation, weeding, collection-metadata tools' },
      { key: 'indie_platform_enabled', label: 'Indie / MetisLib Platform', description: 'Indie author catalog and MetisLib integration' },
      { key: 'free_ebooks_enabled', label: 'Free Ebooks', description: 'Project Gutenberg and other public-domain ebooks' },
      { key: 'streaming_enabled', label: 'Streaming Media', description: 'Streaming video and audio collection' },
      { key: 'digital_access_enabled', label: 'Digital Access', description: 'Database subscriptions and digital-resources directory' },
      { key: 'serials_enabled', label: 'Serials', description: 'Magazines, newspapers, and serials management' },
    ],
  },
  {
    id: 'events-spaces',
    title: 'Events & Spaces',
    toggles: [
      { key: 'events_enabled', label: 'Events', description: 'Events calendar, registration, iCal export' },
      { key: 'meeting_rooms_enabled', label: 'Meeting Rooms', description: 'Room booking and management' },
      { key: 'makerspace_enabled', label: 'Makerspace', description: 'Equipment catalog, certifications, workshops' },
      { key: 'storytime_enabled', label: 'Storytime', description: 'Storytime planning and attendance tracking' },
      { key: 'printing_enabled', label: 'Public Printing', description: 'Public-printing fees, queue, and settings' },
      { key: 'signage_enabled', label: 'Digital Signage', description: 'Digital signage management' },
    ],
  },
  {
    id: 'services-outreach',
    title: 'Services & Outreach',
    toggles: [
      { key: 'home_delivery_enabled', label: 'Home Delivery', description: 'Home delivery enrollment and routing' },
      { key: 'ill_enabled', label: 'Interlibrary Loan', description: 'ILL borrowing and lending' },
      { key: 'outreach_enabled', label: 'Outreach', description: 'Bookmobile, partnerships, outreach reports' },
      { key: 'volunteers_enabled', label: 'Volunteers', description: 'Volunteer scheduling and tracking' },
      { key: 'marketing_enabled', label: 'Marketing', description: 'Email and SMS campaigns, event marketing' },
      { key: 'for_teachers_enabled', label: 'For Teachers Portal', description: 'Teacher portal and school reading partnerships' },
      { key: 'learning_platform_enabled', label: 'Learning Platform', description: 'Courses, lessons, AI literacy labs' },
      { key: 'legal_services_enabled', label: 'Legal Services', description: 'Calculators, court directory, document wizard' },
      { key: 'genealogy_enabled', label: 'Genealogy', description: 'Family tree, timeline, genealogy workspace' },
      { key: 'tech_services_enabled', label: 'Tech Services', description: 'Tech help guides and tech-services portal' },
      { key: 'literacy_programs_enabled', label: 'Literacy Programs', description: 'Literacy program management' },
    ],
  },
  {
    id: 'operations',
    title: 'Operations',
    toggles: [
      { key: 'acquisition_enabled', label: 'Acquisitions', description: 'Purchase orders, EDI, vendors, selection lists' },
      { key: 'processing_queue_enabled', label: 'Processing Queue', description: 'New-item processing queue' },
      { key: 'staff_scheduling_enabled', label: 'Staff Scheduling', description: 'Shift scheduling, swaps, PTO' },
      { key: 'staff_wellness_enabled', label: 'Staff Wellness', description: 'Focus time and staff wellness tools' },
      { key: 'sip2_rfid_enabled', label: 'SIP2 / RFID', description: 'SIP2 endpoint and RFID hardware integration' },
      { key: 'emergency_services_enabled', label: 'Emergency Services', description: 'Panic alert, threat response, safety tools' },
    ],
  },
  {
    id: 'governance-reporting',
    title: 'Governance & Reporting',
    toggles: [
      { key: 'board_features_enabled', label: 'Board Features', description: 'Board meeting tools, motions, voting' },
      { key: 'training_modules_enabled', label: 'Training Modules', description: 'Staff training and certification tracking' },
      { key: 'compliance_enabled', label: 'Compliance', description: 'CIPA, public-records, state-compliance tools' },
      { key: 'banned_books_tracking_enabled', label: 'Banned Books Tracking', description: 'Track book challenges and bans' },
      { key: 'financial_reports_enabled', label: 'Financial Reports', description: 'Fine collection, payment, financial reports' },
      { key: 'community_outcomes_enabled', label: 'Community Outcomes', description: 'Community outcomes dashboard and reporting' },
      { key: 'community_features_enabled', label: 'Community Features', description: 'Community resources directory' },
      { key: 'patron_engagement_enabled', label: 'Patron Engagement', description: 'Cohorts, segmentation, targeted messaging' },
      { key: 'strategic_planning_enabled', label: 'Strategic Planning', description: 'Strategic goals, milestones, plan analytics' },
    ],
  },
  {
    id: 'communications',
    title: 'Communications',
    toggles: [
      { key: 'email_notifications_enabled', label: 'Email Notifications', description: 'Automated email notices to patrons' },
      { key: 'notifications_enabled', label: 'In-App Announcements', description: 'Banners, announcements, and system notices' },
    ],
  },
  {
    id: 'advanced',
    title: 'Advanced',
    toggles: [
      { key: 'beta_features_enabled', label: 'Beta Features', description: 'Opt in to features still in beta testing' },
    ],
  },
]

export const ALL_FEATURE_KEYS: readonly string[] = FEATURE_GROUPS.flatMap((g) => g.toggles.map((t) => t.key))
