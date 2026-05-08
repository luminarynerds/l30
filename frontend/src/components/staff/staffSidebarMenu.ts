/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  LayoutDashboard, ArrowRightLeft, Zap, Users, DoorOpen,
  Library, BookPlus, ShoppingCart, Package, History,
  Heart, BookOpen, Home, ListChecks, ClipboardCheck,
  GraduationCap, Target, ScrollText, Sparkles, BarChart3, FileText,
  Settings, Activity, Server, Upload, Clock, Calendar,
  Wallet, MessageSquare, Plug,
  Scale, Leaf, BookMarked, Handshake, Award, Building2,
  UserCog, Megaphone, Shield,
  ScanLine, AlertTriangle, CloudOff, LifeBuoy, FileCheck, Gavel,
  FolderInput, RefreshCw, Newspaper, TrendingUp,
  Palette, Info,
} from 'lucide-react'
import type { OrganizationFeatures } from '../../contexts/OrganizationFeaturesContext'

export type FeatureFlag = keyof OrganizationFeatures

export interface MenuItem {
  label: string
  path: string
  icon: React.ElementType
  featureFlag?: string
}

export interface SubGroup {
  label: string
  items: MenuItem[]
  defaultCollapsed?: boolean
}

export interface MenuCategory {
  id: string
  label: string
  icon: React.ElementType
  items?: MenuItem[]
  subGroups?: SubGroup[]
  access: string[]
  featureFlag?: string
}

// ---------------------------------------------------------------------------
// Role -> sidebar access mapping (single source of truth)
// Keys are lowercase backend UserRole enum values.
// Board membership is additive — handled in the sidebar component.
// ---------------------------------------------------------------------------

export const ROLE_SIDEBAR_ACCESS: Record<string, string[]> = {
  super_admin: ['dashboard', 'front_desk', 'collection', 'library', 'board', 'reports', 'admin'],
  admin:       ['dashboard', 'front_desk', 'collection', 'library', 'board', 'reports', 'admin'],
  director:    ['dashboard', 'front_desk', 'collection', 'library', 'board', 'reports', 'admin'],
  legal:       ['dashboard', 'front_desk', 'collection', 'library', 'board', 'reports'],
  staff:       ['dashboard', 'front_desk', 'collection', 'library', 'reports'],
  bookmobile:  ['dashboard', 'front_desk', 'collection', 'library', 'reports'],
  homebond:    ['dashboard', 'front_desk', 'collection', 'library', 'reports'],
}

// ---------------------------------------------------------------------------
// Category definitions
// ---------------------------------------------------------------------------

export const MENU_CATEGORIES: MenuCategory[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    access: ['dashboard'],
    items: [
      { label: 'Dashboard', path: '/staff', icon: LayoutDashboard },
    ],
  },
  {
    id: 'front_desk',
    label: 'Front Desk',
    icon: Zap,
    access: ['front_desk'],
    featureFlag: 'front_desk_enabled',
    items: [
      { label: 'Circulation', path: '/staff/circulation', icon: ArrowRightLeft },
      { label: 'Fast Checkout', path: '/staff/checkout/streamlined', icon: Zap },
      { label: 'Patrons', path: '/staff/patrons', icon: Users },
      { label: 'Holds Shelf', path: '/staff/holds/shelf', icon: Package },
      { label: 'Book Drop', path: '/staff/book-drop', icon: ArrowRightLeft },
      { label: 'Cash Drawer', path: '/staff/cash-drawer', icon: Wallet },
      { label: 'Blog', path: '/staff/blog', icon: FileText },
      { label: 'Lost & Found', path: '/staff/found-items', icon: Package },
      { label: 'Panic Alert', path: '/staff/panic-alerts', icon: Shield, featureFlag: 'emergency_services_enabled' },
    ],
  },
  {
    id: 'collection',
    label: 'Collection',
    icon: Library,
    access: ['collection'],
    featureFlag: 'collection_management_enabled',
    subGroups: [
      {
        label: 'Catalog',
        items: [
          { label: 'Cataloging', path: '/staff/cataloging', icon: BookPlus },
          { label: 'Acquisitions', path: '/staff/acquisition', icon: ShoppingCart, featureFlag: 'acquisition_enabled' },
          { label: 'Inventory', path: '/staff/inventory', icon: Package },
          { label: 'Shelf Reading', path: '/staff/shelf-reading', icon: ScanLine },
          { label: 'Item Lifecycle', path: '/staff/lifecycle', icon: History },
          { label: 'Serials', path: '/staff/admin/serials', icon: Newspaper, featureFlag: 'serials_enabled' },
        ],
      },
      {
        label: 'Management',
        items: [
          { label: 'Staff Picks', path: '/staff/picks', icon: ListChecks },
          { label: 'Reading Lists', path: '/staff/reading-lists', icon: BookMarked },
          { label: 'Curated Shelves', path: '/staff/curated-shelves', icon: BookOpen },
          { label: 'Processing Queue', path: '/staff/processing', icon: ClipboardCheck, featureFlag: 'processing_queue_enabled' },
          { label: 'Weeding', path: '/staff/weeding', icon: Leaf },
        ],
      },
    ],
  },
  {
    id: 'library',
    label: 'Library',
    icon: Heart,
    access: ['library'],
    featureFlag: 'community_features_enabled',
    subGroups: [
      {
        label: 'Programs',
        items: [
          { label: 'Events', path: '/staff/events', icon: Calendar, featureFlag: 'events_enabled' },
          { label: 'Reading Programs', path: '/staff/admin/reading-programs', icon: BookMarked, featureFlag: 'reading_programs_enabled' },
          { label: 'Author AMAs', path: '/staff/admin/amas', icon: MessageSquare, featureFlag: 'ama_enabled' },
          { label: 'Book Clubs', path: '/staff/admin/book-clubs', icon: BookOpen, featureFlag: 'book_clubs_enabled' },
          { label: 'Storytime', path: '/staff/storytime', icon: BookOpen, featureFlag: 'storytime_enabled' },
          { label: 'Program Planning', path: '/staff/program-planning', icon: ClipboardCheck, featureFlag: 'events_enabled' },
          { label: 'Partnership Tiers', path: '/staff/admin/partnership-tiers', icon: Handshake, featureFlag: 'reading_programs_enabled' },
          { label: 'Reading Ambassadors', path: '/staff/admin/reading-ambassadors', icon: Award, featureFlag: 'reading_programs_enabled' },
          { label: 'Reading Bundles', path: '/staff/admin/reading-bundles', icon: BookOpen, featureFlag: 'reading_programs_enabled' },
          { label: 'Event Management', path: '/staff/admin/events', icon: Calendar, featureFlag: 'events_enabled' },
        ],
      },
      {
        label: 'Services',
        items: [
          { label: 'Home Delivery', path: '/staff/home-delivery', icon: Home, featureFlag: 'home_delivery_enabled' },
          { label: 'Interlibrary Loan', path: '/staff/interlibrary-loan', icon: ArrowRightLeft, featureFlag: 'ill_enabled' },
          { label: 'Makerspace', path: '/staff/makerspace', icon: Package, featureFlag: 'makerspace_enabled' },
          { label: 'Rooms', path: '/staff/rooms', icon: DoorOpen, featureFlag: 'meeting_rooms_enabled' },
          { label: 'Legal Help', path: '/staff/admin/legal', icon: Scale, featureFlag: 'legal_services_enabled' },
        ],
      },
      {
        label: 'Team',
        items: [
          { label: 'Training', path: '/staff/training', icon: GraduationCap, featureFlag: 'training_modules_enabled' },
          { label: 'My Goals', path: '/staff/strategic', icon: Target, featureFlag: 'board_features_enabled' },
          { label: 'Message Board', path: '/staff/message-board', icon: ScrollText, featureFlag: 'staff_wellness_enabled' },
          { label: 'Shift Swap', path: '/staff/shift-swap', icon: Clock, featureFlag: 'staff_scheduling_enabled' },
        ],
      },
      {
        label: 'Learning',
        items: [
          { label: 'Learning Paths', path: '/staff/admin/learning-paths', icon: GraduationCap, featureFlag: 'learning_platform_enabled' },
          { label: 'Courses', path: '/staff/admin/courses', icon: BookOpen, featureFlag: 'learning_platform_enabled' },
          { label: 'Sessions', path: '/staff/admin/sessions', icon: Clock, featureFlag: 'learning_platform_enabled' },
        ],
      },
    ],
  },
  {
    id: 'board',
    label: 'Board',
    icon: Building2,
    access: ['board'],
    featureFlag: 'board_features_enabled',
    subGroups: [
      {
        label: 'Public',
        items: [
          { label: 'Members', path: '/board/members', icon: Users },
          { label: 'Meetings', path: '/board/meetings', icon: Calendar },
          { label: 'Minutes', path: '/board/minutes', icon: ScrollText },
          { label: 'Motions', path: '/board/motions', icon: Gavel },
          { label: 'Committees', path: '/board/committees', icon: Building2 },
          { label: 'Documents', path: '/board/documents', icon: FileText },
          { label: 'Public Comments', path: '/board/public-comments', icon: MessageSquare },
        ],
      },
      {
        label: 'Administration',
        items: [
          { label: 'Management', path: '/staff/admin/board', icon: Building2 },
          { label: 'Treasurer', path: '/staff/admin/board-treasurer', icon: Wallet },
          { label: 'Strategic Planning', path: '/staff/admin/strategic', icon: Target },
          { label: 'Financial Reports', path: '/staff/admin/financial', icon: FileText, featureFlag: 'financial_reports_enabled' },
          { label: 'Annual Reports', path: '/staff/admin/annual-reports', icon: FileText },
        ],
      },
      {
        label: 'Reports',
        defaultCollapsed: true,
        items: [
          { label: 'Report Generator', path: '/board/reports', icon: ClipboardCheck },
          { label: 'Templates', path: '/board/reports/templates', icon: FileText },
          { label: 'Schedules', path: '/board/reports/schedules', icon: Calendar },
        ],
      },
    ],
  },
  {
    id: 'marketing',
    label: 'Marketing',
    icon: Megaphone,
    access: ['reports'],
    featureFlag: 'marketing_enabled',
    subGroups: [
      {
        label: 'Campaigns',
        items: [
          { label: 'Marketing Hub', path: '/staff/marketing-hub', icon: Sparkles, featureFlag: 'ai_tools_enabled' },
          { label: 'Campaigns', path: '/staff/marketing', icon: Megaphone, featureFlag: 'outreach_enabled' },
          { label: 'Outreach', path: '/staff/outreach', icon: Heart, featureFlag: 'outreach_enabled' },
          { label: 'Social Sharing', path: '/staff/admin/social-sharing', icon: Users },
        ],
      },
      {
        label: 'Analytics',
        items: [
          { label: 'Sharing Analytics', path: '/staff/admin/analytics/sharing', icon: BarChart3 },
          { label: 'Journey Analytics', path: '/staff/admin/analytics/journeys', icon: TrendingUp, featureFlag: 'outreach_enabled' },
        ],
      },
    ],
  },
  {
    id: 'admin',
    label: 'Admin',
    icon: Settings,
    access: ['admin'],
    subGroups: [
      {
        label: 'Dashboards',
        defaultCollapsed: false,
        items: [
          { label: 'Settings Hub', path: '/staff/admin/settings', icon: Settings },
          { label: 'AI Settings', path: '/staff/admin/ai', icon: Zap, featureFlag: 'ai_tools_enabled' },
          { label: 'Compliance', path: '/staff/admin/compliance', icon: Shield, featureFlag: 'compliance_enabled' },
          { label: 'System', path: '/staff/admin/system', icon: Activity },
          { label: 'Outreach', path: '/staff/admin/outreach', icon: Megaphone },
          { label: 'Circulation & Policy', path: '/staff/admin/circulation-policy', icon: BookOpen },
          { label: 'Library Config', path: '/staff/admin/library-config', icon: Building2 },
          { label: 'About Page', path: '/staff/admin/about', icon: Info },
          { label: 'Personalization', path: '/staff/admin/personalization', icon: Palette },
        ],
      },
      {
        label: 'People',
        defaultCollapsed: true,
        items: [
          { label: 'Users', path: '/staff/admin/users', icon: Users },
          { label: 'Beta Invites', path: '/staff/admin/beta-invites', icon: Sparkles },
          { label: 'Staff Management', path: '/staff/admin/staff', icon: UserCog },
        ],
      },
      {
        label: 'Integrations',
        defaultCollapsed: true,
        items: [
          { label: 'SIP2 Self-Checkout', path: '/staff/admin/sip2', icon: ScanLine, featureFlag: 'sip2_rfid_enabled' },
          { label: 'EDI', path: '/staff/admin/edi', icon: Plug, featureFlag: 'acquisition_enabled' },
          { label: 'Z39.50', path: '/staff/admin/z3950', icon: Server },
          { label: 'Library Migration', path: '/staff/admin/migration-project', icon: FolderInput, featureFlag: 'migration_enabled' },
          { label: 'Quick Import', path: '/staff/admin/migration', icon: Upload, featureFlag: 'migration_enabled' },
        ],
      },
      {
        label: 'Emergency',
        defaultCollapsed: true,
        items: [
          { label: 'Operations Dashboard', path: '/emergency-operations', icon: AlertTriangle, featureFlag: 'emergency_services_enabled' },
          { label: 'Closures', path: '/emergency-operations/closures', icon: CloudOff, featureFlag: 'emergency_services_enabled' },
          { label: 'Recovery', path: '/emergency-operations/recovery', icon: RefreshCw, featureFlag: 'emergency_services_enabled' },
          { label: 'Insurance', path: '/emergency-operations/insurance', icon: FileCheck, featureFlag: 'emergency_services_enabled' },
          { label: 'Assessment', path: '/emergency-operations/assessment', icon: ClipboardCheck, featureFlag: 'emergency_services_enabled' },
          { label: 'Community Hubs', path: '/emergency-operations/community-hubs', icon: LifeBuoy, featureFlag: 'emergency_services_enabled' },
        ],
      },
      {
        label: 'Reports',
        defaultCollapsed: true,
        items: [
          { label: 'Analytics', path: '/staff/admin/analytics', icon: BarChart3 },
          { label: 'Unified Reports', path: '/staff/reports/unified', icon: FileText },
          { label: 'Financial', path: '/staff/admin/financial', icon: Wallet, featureFlag: 'financial_reports_enabled' },
          { label: 'Circulation', path: '/staff/reports', icon: ArrowRightLeft, featureFlag: 'front_desk_enabled' },
          { label: 'Usage Stats', path: '/staff/usage-statistics', icon: Activity },
          { label: 'Attendance', path: '/staff/attendance', icon: ClipboardCheck, featureFlag: 'events_enabled' },
          { label: 'School Impact', path: '/staff/admin/school-impact', icon: GraduationCap },
          { label: 'Community Outcomes', path: '/staff/admin/community-outcomes', icon: TrendingUp, featureFlag: 'community_outcomes_enabled' },
        ],
      },
    ],
  },
]
