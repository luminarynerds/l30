import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Settings,
  Cpu,
  MessageSquare,
  BookOpen,
  Shield,
  BarChart3,
  Building2,
  ChevronRight,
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
      { label: "Site Settings", path: "/staff/admin/site-settings", description: "General library configuration" },
      { label: "Organization Features", path: "/staff/admin/features", description: 'Enable or disable system features' },
      { label: "Financial Configuration", path: "/staff/admin/financial-config", description: 'Fines, fees, and payment settings' },
      { label: "User Management", path: "/staff/admin/users", description: 'Patron accounts and roles' },
      { label: "Staff Management", path: "/staff/admin/staff", description: 'Staff accounts and permissions' },
      { label: "Patron Settings", path: "/staff/admin/patron-settings", description: 'Patron types, registration, and card policies' },
      { label: "Staff Settings", path: "/staff/admin/staff-settings", description: 'Roles, permissions, and staff policies' },
      { label: "Circulation Rules", path: "/staff/admin/circulation-rules", description: 'Borrowing rules by patron and material type' },
      { label: "System Limits", path: "/staff/admin/system-limits", description: 'Checkout, hold, and renewal limits' },
      { label: "Material Costs", path: "/staff/admin/material-costs", description: 'Replacement and processing costs' },
      { label: "Community Resources", path: "/staff/admin/community-resources", description: "Manage community resource links shown on public pages" },
    ],
  },
  {
    title: "Technology & AI",
    icon: Cpu,
    items: [
      { label: "AI Settings", path: "/staff/admin/ai", description: 'AI features and model configuration' },
      { label: "Library AI Agents", path: "/staff/admin/ai/agents", description: 'Manage AI agent behaviors' },
      { label: "AI Training Pipeline", path: "/staff/admin/ai/training", description: 'Fine-tune models, review training data, run batch jobs' },
      { label: "Recommendations", path: "/staff/admin/recommendations", description: 'Recommendation engine tuning' },
      { label: "Semantic Search", path: "/staff/admin/semantic-search", description: 'Vector search and recommendations' },
      { label: "Search Engine", path: "/staff/admin/search-engine", description: 'Catalog search backend configuration' },
    ],
  },
  {
    title: "Marketing & Outreach",
    icon: Megaphone,
    items: [
      { label: "Marketing Hub", path: "/staff/marketing-hub", description: "AI-powered marketing copy, posters, and campaigns" },
      { label: "Marketing Campaigns", path: "/staff/marketing", description: "Manage outreach campaigns and segments" },
      { label: "Email Marketing (Mailchimp)", path: "/staff/admin/email-marketing", description: "Mailchimp connector and newsletter sync" },
      { label: "Event Marketing", path: "/staff/admin/event-marketing", description: "Promotion tools for upcoming events" },
      { label: "Social Sharing", path: "/staff/admin/social-sharing", description: "Social media sharing config" },
      { label: "Meta Tags", path: "/staff/admin/meta-tags", description: "SEO and metadata settings" },
    ],
  },
  {
    title: "Communication",
    icon: MessageSquare,
    items: [
      { label: "Email & Notifications", path: "/staff/admin/email-notifications", description: 'Email templates, delivery, and transactional mail' },
      { label: "SMS Settings", path: "/staff/admin/sms", description: "Text message notifications" },
      { label: "Personalization", path: "/staff/admin/personalization", description: "Patron experience customization" },
    ],
  },
  {
    title: "Content & Programs",
    icon: BookOpen,
    items: [
      { label: "Learning Paths", path: "/staff/admin/learning-paths", description: "Guided learning sequences" },
      { label: "Courses", path: "/staff/admin/courses", description: "Course catalog management" },
      { label: "Databases", path: "/staff/admin/databases", description: 'Database subscriptions and access' },
      { label: "Reading Programs", path: "/staff/admin/reading-programs", description: 'Reading challenges and tracking' },
      { label: "EDI Settings", path: "/staff/admin/edi", description: "Electronic data interchange" },
      { label: "Seed Library", path: "/staff/admin/seed-library", description: "Seed lending collection" },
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
      { label: "Legal", path: "/staff/admin/legal", description: 'Legal policies and documents' },
      { label: "Unified Compliance Audit", path: "/staff/admin/unified-compliance", description: "Cross-regulation compliance" },
      { label: "CIPA Compliance", path: "/staff/admin/cipa", description: "Internet filtering compliance" },
      { label: "State Compliance", path: "/staff/admin/state-compliance", description: "State reporting requirements" },
      { label: "Law Enforcement", path: "/staff/admin/law-enforcement", description: 'Law enforcement request handling' },
      { label: "Ban Tracker", path: "/staff/admin/ban-tracker", description: 'Book challenge and ban tracking' },
      { label: "Public Records", path: "/staff/admin/public-records", description: "Public records requests" },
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
      { label: "System Health", path: "/staff/admin/system-health", description: 'Server and service health checks' },
      { label: "Monitoring", path: "/staff/admin/monitoring", description: 'Performance monitoring and API status' },
      { label: "API Status", path: "/staff/admin/api-status", description: 'External API health and quotas' },
      { label: "Cache Metrics", path: "/staff/admin/cache", description: 'Cache hit rates and memory usage' },
      { label: "Storage", path: "/staff/admin/storage", description: 'Object storage and file uploads' },
      { label: "Security", path: "/staff/admin/security", description: 'Auth, sessions, password policy' },
      { label: "Scheduler", path: "/staff/admin/scheduler", description: 'Background jobs and APScheduler tasks' },
      { label: "Virus Scanning", path: "/staff/admin/virus-scan", description: 'File upload scanning config' },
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
];

export default function AdminSettingsHubPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return SETTINGS_CATEGORIES;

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
  }, [searchQuery]);

  const totalItems = SETTINGS_CATEGORIES.reduce((sum, c) => sum + c.items.length, 0);
  const filteredItems = filteredCategories.reduce((sum, c) => sum + c.items.length, 0);

  return (
    <AdminShell
      title="Settings Hub"
      subtitle={`${totalItems} settings across ${SETTINGS_CATEGORIES.length} categories`}
      icon={<Settings className="w-7 h-7 text-lsc-orange" />}
    >
      {/* Search */}
      <div className="mb-6 relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/60" />
        <input
          type="text"
          placeholder={t('placeholder.adminSettingsHub.searchSettings')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/40 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange/50"
        />
        {searchQuery && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
            {filteredItems} result{filteredItems !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div>
        {filteredCategories.length === 0 ? (
          <div className="text-center py-12">
            <Search className="w-12 h-12 mx-auto text-lsc-dark/20 dark:text-lsc-cream/20" />
            <p className="mt-4 text-lsc-dark/60 dark:text-lsc-cream/60">
              No settings match &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              onClick={() => setSearchQuery("")}
              className="mt-2 text-lsc-orange hover:underline text-sm"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredCategories.map((category) => {
              const Icon = category.icon;
              return (
                <div
                  key={category.title}
                  className="bg-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden"
                >
                  <div className="px-5 py-4 border-b border-lsc-border dark:border-earth-700 flex items-center gap-3">
                    <div className="bg-lsc-orange/10 dark:bg-lsc-orange/20 p-2 rounded-lg">
                      <Icon className="w-5 h-5 text-lsc-orange" />
                    </div>
                    <div>
                      <h2 className="font-semibold text-lsc-dark dark:text-lsc-cream">
                        {category.title}
                      </h2>
                      <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50">
                        {category.items.length} setting{category.items.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                  <ul className="divide-y divide-lsc-border/50 dark:divide-earth-700/50">
                    {category.items.map((item) => (
                      <li key={item.path}>
                        <Link
                          to={item.path}
                          className="flex items-center justify-between px-5 py-3 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors group"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange transition-colors">
                              {item.label}
                            </p>
                            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 truncate">
                              {item.description}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-orange flex-shrink-0 ml-2 transition-colors" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
