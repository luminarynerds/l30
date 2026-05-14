/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Settings,
  Cpu,
  BookOpen,
  Shield,
  BarChart3,
  Building2,
  ChevronRight,
  ChevronDown,
  Globe,
  Megaphone,
  Plug,
} from "lucide-react";
import { AdminShell } from '../components/shells';
import { t } from '@/i18n'

interface SettingsItem {
  label: string;
  path: string;
  description: string;
}

interface SettingsCategory {
  title: string;
  icon: React.ElementType;
  items: SettingsItem[];
}

const SETTINGS_CATEGORIES: SettingsCategory[] = [
  {
    title: "Library Operations",
    icon: Building2,
    items: [
      { label: "Circulation & Policy", path: "/staff/admin/circulation-policy", description: "Borrowing rules, fines, patron types, and staff policies" },
      { label: "Library Configuration", path: "/staff/admin/library-config", description: "Site settings, feature toggles, and community resources" },
      { label: "User Management", path: "/staff/admin/users", description: "Patron accounts and roles" },
      { label: "Staff Management", path: "/staff/admin/staff", description: "Staff accounts and permissions" },
    ],
  },
  {
    title: "Technology & AI",
    icon: Cpu,
    items: [
      { label: "AI Settings", path: "/staff/admin/ai", description: "All AI features, models, and controls in one place" },
      { label: "Search Engine", path: "/staff/admin/search-engine", description: "Catalog search backend (PostgreSQL or Elasticsearch)" },
    ],
  },
  {
    title: "Outreach & Communications",
    icon: Megaphone,
    items: [
      { label: "Outreach Dashboard", path: "/staff/admin/outreach", description: "Email, SMS, campaigns, and patron communication tools" },
      { label: "Meta Tags", path: "/staff/admin/meta-tags", description: "SEO and metadata settings" },
      { label: "Social Sharing", path: "/staff/admin/social-sharing", description: "Social media sharing config" },
      { label: "Personalization", path: "/staff/admin/personalization", description: "Patron experience customization" },
    ],
  },
  {
    title: "Content & Programs",
    icon: BookOpen,
    items: [
      { label: "Learning Paths", path: "/staff/admin/learning-paths", description: "Guided learning sequences" },
      { label: "Courses", path: "/staff/admin/courses", description: "Course catalog management" },
      { label: "Sessions", path: "/staff/admin/sessions", description: "Schedule and manage learning sessions" },
      { label: "Events", path: "/staff/admin/events", description: "Create and manage library events" },
      { label: "Databases", path: "/staff/admin/databases", description: 'Database subscriptions and access' },
      { label: "Reading Programs", path: "/staff/admin/reading-programs", description: 'Reading challenges and tracking' },
      { label: "EDI Settings", path: "/staff/admin/edi", description: "Electronic data interchange" },
      { label: "Legal Resources", path: "/staff/admin/legal", description: "Legal aid clinics, providers, forms, and guides for patrons" },
    ],
  },
  {
    title: "Web & SEO",
    icon: Globe,
    items: [
      { label: "About Us Page", path: "/staff/admin/about", description: 'Public about page content' },
      { label: "Link Health", path: "/staff/admin/link-health", description: "Broken link detection" },
    ],
  },
  {
    title: "Compliance & Legal",
    icon: Shield,
    items: [
      { label: "Compliance Dashboard", path: "/staff/admin/compliance", description: "All compliance requirements, deadlines, and action items in one place" },
      { label: "Legal Resources", path: "/staff/admin/legal", description: "Legal aid clinics, providers, forms, and guides for patrons" },
    ],
  },
  {
    title: "Analytics & Reports",
    icon: BarChart3,
    items: [
      { label: "Analytics Dashboard", path: "/staff/admin/analytics", description: 'Usage statistics, sharing, and trends' },
      { label: "Financial Reports", path: "/staff/admin/financial", description: 'Budget and financial data' },
      { label: "Annual Reports", path: "/staff/admin/annual-reports", description: "Yearly performance reports" },
    ],
  },
  {
    title: "Board & Finance",
    icon: Settings,
    items: [
      { label: "Board Management", path: "/staff/admin/board", description: 'Board members and meetings' },
      { label: "Strategic Planning", path: "/staff/admin/strategic", description: 'Strategic goals and initiatives' },
      { label: "Treasury", path: "/staff/admin/treasurer", description: 'Treasury, fund management, and oversight' },
    ],
  },
  {
    title: "System & Monitoring",
    icon: Cpu,
    items: [
      { label: "System Dashboard", path: "/staff/admin/system", description: "Server health, cache, storage, and background jobs in one place" },
      { label: "System Integrations", path: "/staff/admin/integrations", description: "Status and test buttons for external services (email, SMS, payments, backups, etc.)" },
    ],
  },
  {
    title: "Integrations",
    icon: Plug,
    items: [
      { label: "SIP2 Self-Checkout", path: "/staff/admin/sip2", description: 'Self-checkout kiosk protocol' },
      { label: "Z39.50", path: "/staff/admin/z3950", description: 'Bibliographic record import protocol' },
      { label: "EDI", path: "/staff/admin/edi", description: 'Electronic data interchange for vendors' },
      { label: "Acquisitions", path: "/staff/admin/acquisition", description: 'Vendors, funds, purchase orders' },
      { label: "Home Delivery", path: "/staff/admin/home-delivery-settings", description: 'Home delivery service config' },
      { label: "Library Migration", path: "/staff/admin/migration-project", description: 'Migrate from another ILS' },
      { label: "Audiobooks", path: "/staff/admin/audiobooks", description: 'Audiobook provider integration' },
    ],
  },
  {
    title: "Offboarding",
    icon: Shield,
    items: [
      { label: "Data Export", path: "/staff/admin/data-export", description: 'Download a portable archive of your library system — wipe can be requested after' },
    ],
  },
];

export default function AdminSettingsHubPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const isSearching = searchQuery.trim().length > 0;

  const filteredCategories = useMemo(() => {
    if (!isSearching) return SETTINGS_CATEGORIES;

    const query = searchQuery.toLowerCase();
    return SETTINGS_CATEGORIES.map((category) => ({
      ...category,
      items: category.items.filter(
        (item) =>
          item.label.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          category.title.toLowerCase().includes(query)
      ),
    })).filter((category) => category.items.length > 0);
  }, [searchQuery, isSearching]);

  const totalItems = SETTINGS_CATEGORIES.reduce((sum, c) => sum + c.items.length, 0);
  const filteredItems = filteredCategories.reduce((sum, c) => sum + c.items.length, 0);

  const toggleCategory = (title: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(title)) {
        next.delete(title);
      } else {
        next.add(title);
      }
      return next;
    });
  };

  return (
    <AdminShell
      title="Settings Hub"
      subtitle={`${totalItems} settings across ${SETTINGS_CATEGORIES.length} categories`}
      icon={<Settings className="w-7 h-7 text-lsc-rose" />}
    >
      {/* Search */}
      <div className="mb-6 relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60" />
        <input
          type="text"
          placeholder={t('placeholder.adminSettingsHub.searchSettings')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/70 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-rose/50"
        />
        {isSearching && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
            {filteredItems} result{filteredItems !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div>
        {filteredCategories.length === 0 ? (
          <div className="text-center py-12">
            <Search className="w-12 h-12 mx-auto text-lsc-dark/20 dark:text-lsc-cream/20" />
            <p className="mt-4 text-lsc-dark/70 dark:text-lsc-cream/60">
              No settings match &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              onClick={() => setSearchQuery("")}
              className="mt-2 text-lsc-rose hover:underline text-sm"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredCategories.map((category) => {
              const Icon = category.icon;
              const isOpen = isSearching || expanded.has(category.title);
              return (
                <div
                  key={category.title}
                  className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.title)}
                    className="w-full px-5 py-4 flex items-center gap-3 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors text-left"
                    aria-expanded={isOpen}
                  >
                    <div className="bg-lsc-rose/10 dark:bg-lsc-rose/20 p-2 rounded-lg flex-shrink-0">
                      <Icon className="w-5 h-5 text-lsc-rose" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                        {category.title}
                      </h2>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
                        {category.items.length} setting{category.items.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <ul className="border-t border-lsc-border dark:border-earth-700 divide-y divide-lsc-border/50 dark:divide-earth-700/50">
                      {category.items.map((item) => (
                        <li key={item.path}>
                          <Link
                            to={item.path}
                            className="flex items-center justify-between px-5 py-3 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors group"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors">
                                {item.label}
                              </p>
                              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50 truncate">
                                {item.description}
                              </p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-rose flex-shrink-0 ml-2 transition-colors" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
