/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  LayoutDashboard, ArrowRightLeft, Zap, Users,
  Library, BookPlus, Package,
  Heart, Home, ListChecks,
  GraduationCap, BarChart3, FileText,
  Settings, Activity, Calendar,
  Wallet, BookMarked, Building2, Megaphone, Shield, Ticket,
  MessageCircle, Sparkles, BrainCircuit, Bot, HeartHandshake, PhoneOff, BatteryLow, Baby, MapPin, BookOpen, Mail, Gift, MessageSquare,
  Receipt, Calculator, Banknote, UserCheck, Rocket, ShieldCheck, Database,
  Archive, Monitor, Network, Tag, MessageSquareText, Upload, Files, LineChart,
  FileDown, Wand2, BookKey, PackageSearch, TestTube, Flag, Truck, BellOff, Compass, School, HelpCircle} from 'lucide-react'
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
  super_admin: ['help', 'dashboard', 'front_desk', 'collection', 'library', 'board', 'reports', 'admin'],
  admin:       ['help', 'dashboard', 'front_desk', 'collection', 'library', 'board', 'reports', 'admin'],
  director:    ['help', 'dashboard', 'front_desk', 'collection', 'library', 'board', 'reports', 'admin'],
  legal:       ['help', 'dashboard', 'front_desk', 'collection', 'library', 'board', 'reports'],
  staff:       ['help', 'dashboard', 'front_desk', 'collection', 'library', 'reports'],
  bookmobile:  ['help', 'dashboard', 'front_desk', 'collection', 'library', 'reports'],
  homebond:    ['help', 'dashboard', 'front_desk', 'collection', 'library', 'reports'],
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
      { label: 'Front Desk Hub', path: '/staff/front-desk-hub', icon: Zap },
      { label: 'Circulation', path: '/staff/circulation', icon: ArrowRightLeft },
      { label: 'Fast Checkout', path: '/staff/checkout/streamlined', icon: Zap },
      { label: 'Patrons', path: '/staff/patrons', icon: Users },
      { label: 'Holds Shelf', path: '/staff/holds/shelf', icon: Package },
      { label: 'Transit', path: '/staff/transit', icon: Truck },
    ],
  },
  {
    id: 'collection',
    label: 'Collection',
    icon: Library,
    access: ['collection'],
    featureFlag: 'collection_management_enabled',
    items: [
      { label: 'Collection Hub', path: '/staff/collection-hub', icon: Library },
      { label: 'Intelligence', path: '/staff/collection-dashboard', icon: BarChart3 },
      { label: 'Cataloging', path: '/staff/cataloging', icon: BookPlus },
      { label: 'MARC Macros', path: '/staff/marc-macros', icon: Wand2 },
      { label: 'Export MARC', path: '/staff/export-marc', icon: FileDown },
      { label: 'Local Authorities', path: '/staff/local-authorities', icon: BookKey },
      { label: 'Inventory', path: '/staff/inventory', icon: Package },
      { label: 'Mobile Audit', path: '/staff/inventory/mobile-audit', icon: PackageSearch },
      { label: 'Staff Picks', path: '/staff/picks', icon: ListChecks },
      { label: 'Home Page', path: '/staff/home-page', icon: Home },
      { label: 'Collection Analytics', path: '/staff/collection-analytics', icon: BarChart3 },
      { label: 'Archival Collections', path: '/staff/admin/archival-collections', icon: Archive },
      { label: 'Mood Categories', path: '/staff/admin/mood-categories', icon: Tag },
    ],
  },
  {
    id: 'library',
    label: 'Library',
    icon: Heart,
    access: ['library'],
    featureFlag: 'community_features_enabled',
    items: [
      { label: 'Library Hub', path: '/staff/library-hub', icon: Heart },
      { label: 'Events', path: '/staff/events', icon: Calendar, featureFlag: 'events_enabled' },
      { label: 'Programming Partners', path: '/staff/program-partners', icon: Users, featureFlag: 'events_enabled' },
      { label: 'Blog', path: '/staff/blog', icon: FileText },
      { label: 'Reading Programs', path: '/staff/admin/reading-programs', icon: BookMarked, featureFlag: 'reading_programs_enabled' },
      { label: 'Book Clubs', path: '/staff/admin/book-clubs', icon: Users, featureFlag: 'book_clubs_enabled' },
      { label: 'Services', path: '/staff/home-delivery', icon: Home, featureFlag: 'home_delivery_enabled' },
      { label: 'Training', path: '/staff/training', icon: GraduationCap, featureFlag: 'training_modules_enabled' },
      { label: 'Library Visits', path: '/staff/library-visits', icon: School, featureFlag: 'learning_platform_enabled' },
      { label: 'Onboarding', path: '/staff/onboarding', icon: Compass },
      { label: 'Computers', path: '/staff/computers', icon: Monitor, featureFlag: 'tech_services_enabled' },
      { label: 'Reference Chat', path: '/staff/reference-chat', icon: MessageCircle, featureFlag: 'ai_tools_enabled' },
    ],
  },
  {
    id: 'volunteers',
    label: 'Volunteers',
    icon: HeartHandshake,
    access: ['library'],
    featureFlag: 'volunteers_enabled',
    items: [
      { label: 'Volunteers', path: '/staff/volunteers', icon: HeartHandshake },
      { label: 'Teen Volunteers', path: '/staff/teen-volunteers', icon: Users },
    ],
  },
  {
    id: 'scheduling',
    label: 'Scheduling',
    icon: Calendar,
    access: ['library'],
    featureFlag: 'staff_scheduling_enabled',
    items: [
      { label: 'Scheduling Hub', path: '/staff/fair-scheduling', icon: Calendar },
      { label: 'Generate Schedule', path: '/staff/fair-scheduling/generate', icon: Sparkles },
      { label: 'Profiles', path: '/staff/fair-scheduling/profiles', icon: Users },
      { label: 'Preferences', path: '/staff/fair-scheduling/preferences', icon: Settings },
      { label: 'Call-Outs', path: '/staff/fair-scheduling/call-outs', icon: PhoneOff },
      { label: 'Fatigue', path: '/staff/fair-scheduling/fatigue', icon: BatteryLow },
      { label: 'Explanations', path: '/staff/fair-scheduling/explanations', icon: MessageCircle },
      { label: 'Payroll', path: '/staff/fair-scheduling/payroll', icon: Wallet },
      { label: 'Focus Time', path: '/staff/focus-time', icon: BellOff, featureFlag: 'staff_wellness_enabled' },
    ],
  },
  {
    id: 'parent_onboarding',
    label: 'Parent Onboarding',
    icon: Baby,
    access: ['library'],
    featureFlag: 'parent_onboarding_enabled',
    items: [
      { label: 'Overview', path: '/staff/parent-onboarding', icon: LayoutDashboard },
      { label: 'Childcare', path: '/staff/parent-onboarding/childcare', icon: Home },
      { label: 'Connection Groups', path: '/staff/parent-onboarding/connection-groups', icon: Users },
      { label: 'Home Visits', path: '/staff/parent-onboarding/home-visits', icon: MapPin },
      { label: 'Resources', path: '/staff/parent-onboarding/resources', icon: BookOpen },
    ],
  },
  {
    id: 'courses',
    label: 'Courses',
    icon: GraduationCap,
    access: ['admin'],
    featureFlag: 'learning_platform_enabled',
    items: [
      { label: 'Course Templates', path: '/staff/admin/courses/templates', icon: Files },
      { label: 'Course Import', path: '/staff/admin/courses/import', icon: Upload },
      { label: 'Course Feedback', path: '/staff/admin/courses/feedback', icon: MessageSquareText },
    ],
  },
  {
    id: 'board',
    label: 'Board',
    icon: Building2,
    access: ['board'],
    featureFlag: 'board_features_enabled',
    items: [
      { label: 'Board Hub', path: '/staff/board-hub', icon: Building2 },
      { label: 'Members', path: '/board/members', icon: Users },
      { label: 'Meetings', path: '/board/meetings', icon: Calendar },
      { label: 'Documents', path: '/board/documents', icon: FileText },
      { label: 'Public Comments', path: '/staff/admin/board/public-comments', icon: MessageSquare },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    access: ['reports'],
    items: [
      { label: 'Report Hub', path: '/staff/report-hub', icon: BarChart3 },
      { label: 'Circulation', path: '/staff/reports', icon: ArrowRightLeft },
      { label: 'Financial', path: '/staff/admin/financial', icon: Wallet },
      { label: 'Financial Config', path: '/staff/admin/financial-config', icon: Receipt },
      { label: 'Material Costs', path: '/staff/admin/material-costs', icon: Calculator },
      { label: 'Annual Reports', path: '/staff/admin/annual-reports', icon: FileText },
      { label: 'Website Traffic', path: '/staff/admin/website-analytics', icon: BarChart3 },
    ],
  },
  {
    id: 'marketing',
    label: 'Marketing',
    icon: Megaphone,
    access: ['reports'],
    featureFlag: 'marketing_enabled',
    items: [
      { label: 'Marketing Dashboard', path: '/staff/marketing-nav', icon: Megaphone },
      { label: 'AI Marketing Hub', path: '/staff/marketing-hub', icon: Sparkles, featureFlag: 'ai_tools_enabled' },
      { label: 'Campaigns', path: '/staff/marketing', icon: Megaphone, featureFlag: 'outreach_enabled' },
      { label: 'Email Marketing', path: '/staff/admin/email-marketing', icon: Mail, featureFlag: 'outreach_enabled' },
      { label: 'Event Marketing', path: '/staff/admin/event-marketing', icon: Ticket, featureFlag: 'outreach_enabled' },
      { label: 'Beta Invites', path: '/staff/admin/beta-invites', icon: Gift },
      { label: 'Analytics', path: '/staff/admin/analytics/sharing', icon: BarChart3 },
    ],
  },
  {
    id: 'admin',
    label: 'Admin',
    icon: Settings,
    access: ['admin'],
    items: [
      { label: 'Settings Hub', path: '/staff/admin/settings', icon: Settings },
      { label: 'System', path: '/staff/admin/system', icon: Activity },
      { label: 'Cache', path: '/staff/admin/cache', icon: Database },
      { label: 'Virus Scan', path: '/staff/admin/virus-scan', icon: ShieldCheck },
      { label: 'Releases', path: '/staff/admin/releases', icon: Rocket, featureFlag: 'acquisition_enabled' },
      { label: 'Pay Rates', path: '/staff/admin/pay-rates', icon: Banknote },
      { label: 'Attendance', path: '/staff/admin/attendance', icon: UserCheck, featureFlag: 'events_enabled' },
      { label: 'Compliance', path: '/staff/admin/compliance', icon: Shield, featureFlag: 'compliance_enabled' },
      { label: 'Unified Compliance', path: '/staff/admin/unified-compliance', icon: ShieldCheck, featureFlag: 'compliance_enabled' },
      { label: 'Analytics', path: '/staff/admin/analytics', icon: BarChart3 },
      { label: 'Strategic Analytics', path: '/staff/admin/strategic/analytics', icon: LineChart, featureFlag: 'board_features_enabled' },
      { label: 'Website Analytics', path: '/staff/admin/website-analytics', icon: BarChart3 },
      { label: 'Computers', path: '/staff/admin/computers', icon: Monitor },
      { label: 'Consortium', path: '/staff/admin/consortium', icon: Network, featureFlag: 'outreach_enabled' },
      { label: 'Support', path: '/staff/support/tickets', icon: Ticket, featureFlag: 'ai_tools_enabled' },
      { label: 'Support triage', path: '/staff/support/triage', icon: MessageSquare },
      { label: 'AI Tickets', path: '/staff/support/ai-tickets', icon: Bot, featureFlag: 'ai_tools_enabled' },
      { label: 'AI Settings', path: '/staff/admin/ai', icon: BrainCircuit, featureFlag: 'ai_tools_enabled' },
      { label: 'AI Agents', path: '/staff/admin/ai/agents', icon: Bot, featureFlag: 'ai_tools_enabled' },
      { label: 'AI Training', path: '/staff/admin/ai/training', icon: GraduationCap, featureFlag: 'ai_tools_enabled' },
      { label: 'Feature Flags', path: '/staff/feature-flags', icon: Flag },
      { label: 'RFID Simulator', path: '/staff/rfid/simulator', icon: TestTube },
    ],
  },
  {
    id: 'help',
    label: 'Help & Training',
    icon: HelpCircle,
    access: ['help'],
    items: [
      { label: 'Staff Knowledge Base', path: '/staff/knowledge-base', icon: BookOpen },
      { label: 'Patron Help Center', path: '/help', icon: HelpCircle },
      { label: 'Training', path: '/staff/training', icon: GraduationCap, featureFlag: 'training_modules_enabled' },
    ],
  },
]
