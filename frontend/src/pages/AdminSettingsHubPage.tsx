/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  Settings,
  Cpu,
  BookOpen,
  Shield,
  BarChart3,
  Building2,
  Globe,
  Megaphone,
  Plug,
} from "lucide-react";
import { t } from "@/i18n";
import NavigationHub, { type HubCategory } from "../components/navigation/NavigationHub";

const SETTINGS_CATEGORIES: HubCategory[] = [
  {
    id: "library-operations",
    title: "Library Operations",
    icon: Building2,
    items: [
      { label: "Circulation & Policy", to: "/staff/admin/circulation-policy", description: "Borrowing rules, fines, patron types, and staff policies" },
      { label: "Library Configuration", to: "/staff/admin/library-config", description: "Site settings, feature toggles, and community resources" },
      { label: "User Management", to: "/staff/admin/users", description: "Patron accounts and roles" },
      { label: "Staff Management", to: "/staff/admin/staff", description: "Staff accounts and permissions" },
    ],
  },
  {
    id: "technology-ai",
    title: "Technology & AI",
    icon: Cpu,
    items: [
      { label: "AI Settings", to: "/staff/admin/ai", description: "All AI features, models, and controls in one place" },
      { label: "Search Engine", to: "/staff/admin/search-engine", description: "Catalog search backend (PostgreSQL or Elasticsearch)" },
    ],
  },
  {
    id: "outreach-communications",
    title: "Outreach & Communications",
    icon: Megaphone,
    items: [
      { label: "Outreach Dashboard", to: "/staff/admin/outreach", description: "Email, SMS, campaigns, and patron communication tools" },
      { label: "Meta Tags", to: "/staff/admin/meta-tags", description: "SEO and metadata settings" },
      { label: "Social Sharing", to: "/staff/admin/social-sharing", description: "Social media sharing config" },
      { label: "Personalization", to: "/staff/admin/personalization", description: "Patron experience customization" },
    ],
  },
  {
    id: "content-programs",
    title: "Content & Programs",
    icon: BookOpen,
    items: [
      { label: "Learning Paths", to: "/staff/admin/learning-paths", description: "Guided learning sequences" },
      { label: "Courses", to: "/staff/admin/courses", description: "Course catalog management" },
      { label: "Sessions", to: "/staff/admin/sessions", description: "Schedule and manage learning sessions" },
      { label: "Events", to: "/staff/admin/events", description: "Create and manage library events" },
      { label: "Databases", to: "/staff/admin/databases", description: "Database subscriptions and access" },
      { label: "Reading Programs", to: "/staff/admin/reading-programs", description: "Reading challenges and tracking" },
      { label: "EDI Settings", to: "/staff/admin/edi", description: "Electronic data interchange" },
      { label: "Legal Resources", to: "/staff/admin/legal", description: "Legal aid clinics, providers, forms, and guides for patrons" },
    ],
  },
  {
    id: "web-seo",
    title: "Web & SEO",
    icon: Globe,
    items: [
      { label: "About Us Page", to: "/staff/admin/about", description: "Public about page content" },
      { label: "Link Health", to: "/staff/admin/link-health", description: "Broken link detection" },
    ],
  },
  {
    id: "compliance-legal",
    title: "Compliance & Legal",
    icon: Shield,
    items: [
      { label: "Compliance Dashboard", to: "/staff/admin/compliance", description: "All compliance requirements, deadlines, and action items in one place" },
      { label: "Legal Resources", to: "/staff/admin/legal", description: "Legal aid clinics, providers, forms, and guides for patrons" },
    ],
  },
  {
    id: "analytics-reports",
    title: "Analytics & Reports",
    icon: BarChart3,
    items: [
      { label: "Analytics Dashboard", to: "/staff/admin/analytics", description: "Usage statistics, sharing, and trends" },
      { label: "Financial Reports", to: "/staff/admin/financial", description: "Budget and financial data" },
      { label: "Annual Reports", to: "/staff/admin/annual-reports", description: "Yearly performance reports" },
    ],
  },
  {
    id: "board-finance",
    title: "Board & Finance",
    icon: Settings,
    items: [
      { label: "Board Management", to: "/staff/admin/board", description: "Board members and meetings" },
      { label: "Strategic Planning", to: "/staff/admin/strategic", description: "Strategic goals and initiatives" },
      { label: "Treasury", to: "/staff/admin/treasurer", description: "Treasury, fund management, and oversight" },
    ],
  },
  {
    id: "system-monitoring",
    title: "System & Monitoring",
    icon: Cpu,
    items: [
      { label: "System Dashboard", to: "/staff/admin/system", description: "Server health, cache, storage, and background jobs in one place" },
      { label: "System Integrations", to: "/staff/admin/integrations", description: "Status and test buttons for external services (email, SMS, payments, backups, etc.)" },
    ],
  },
  {
    id: "integrations",
    title: "Integrations",
    icon: Plug,
    items: [
      { label: "SIP2 Self-Checkout", to: "/staff/admin/sip2", description: "Self-checkout kiosk protocol" },
      { label: "Z39.50", to: "/staff/admin/z3950", description: "Bibliographic record import protocol" },
      { label: "EDI", to: "/staff/admin/edi", description: "Electronic data interchange for vendors" },
      { label: "Acquisitions", to: "/staff/admin/acquisition", description: "Vendors, funds, purchase orders" },
      { label: "Home Delivery", to: "/staff/admin/home-delivery-settings", description: "Home delivery service config" },
      { label: "Library Migration", to: "/staff/admin/migration-project", description: "Migrate from another ILS" },
      { label: "Audiobooks", to: "/staff/admin/audiobooks", description: "Audiobook provider integration" },
    ],
  },
  {
    id: "offboarding",
    title: "Offboarding",
    icon: Shield,
    items: [
      { label: "Data Export", to: "/staff/admin/data-export", description: "Download a portable archive of your library system — wipe can be requested after" },
    ],
  },
];

export default function AdminSettingsHubPage() {
  return (
    <NavigationHub
      title="Settings Hub"
      icon={<Settings className="w-7 h-7 text-lsc-rose" />}
      categories={SETTINGS_CATEGORIES}
      searchPlaceholder={t("placeholder.adminSettingsHub.searchSettings")}
      columns={3}
      itemNoun={{ singular: "setting", plural: "settings" }}
      persistExpansion
    />
  );
}
