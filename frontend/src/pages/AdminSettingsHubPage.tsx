import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "../components/admin/AdminLayout";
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
} from "lucide-react";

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
      { label: "Site Settings", path: "/admin/site-settings", description: "General library configuration" },
      { label: "Organization Features", path: "/admin/features", description: 'Enable or disable system features' },
      { label: "Financial Configuration", path: "/admin/financial-config", description: 'Fines, fees, and payment settings' },
      { label: "User Management", path: "/admin/users", description: 'Patron accounts and roles' },
      { label: "Staff Management", path: "/admin/staff", description: 'Staff accounts and permissions' },
      { label: "System Limits", path: "/admin/system-limits", description: 'Checkout, hold, and renewal limits' },
      { label: "Material Costs", path: "/admin/material-costs", description: 'Replacement and processing costs' },
    ],
  },
  {
    title: "Technology & AI",
    icon: Cpu,
    items: [
      { label: "AI Settings", path: "/admin/ai", description: 'AI features and model configuration' },
      { label: "Library AI Agents", path: "/admin/ai/agents", description: 'Manage AI agent behaviors' },
      { label: "Semantic Search", path: "/admin/semantic-search", description: 'Vector search and recommendations' },
    ],
  },
  {
    title: "Communication",
    icon: MessageSquare,
    items: [
      { label: "Email & Notifications", path: "/admin/email-notifications", description: 'Email templates, delivery, and marketing' },
      { label: "SMS Settings", path: "/admin/sms", description: "Text message notifications" },
      { label: "Personalization", path: "/admin/personalization", description: "Patron experience customization" },
    ],
  },
  {
    title: "Content & Programs",
    icon: BookOpen,
    items: [
      { label: "Learning Paths", path: "/admin/learning-paths", description: "Guided learning sequences" },
      { label: "Courses", path: "/admin/courses", description: "Course catalog management" },
      { label: "Databases", path: "/admin/databases", description: 'Database subscriptions and access' },
      { label: "Reading Programs", path: "/admin/reading-programs", description: 'Reading challenges and tracking' },
      { label: "OverDrive Settings", path: "/admin/overdrive", description: 'OverDrive and audiobook integration' },
      { label: "EDI Settings", path: "/admin/edi", description: "Electronic data interchange" },
      { label: "Seed Library", path: "/admin/seed-library", description: "Seed lending collection" },
    ],
  },
  {
    title: "Web & SEO",
    icon: Globe,
    items: [
      { label: "About Us Page", path: "/admin/about", description: 'Public about page content' },
      { label: "Meta Tags", path: "/admin/meta-tags", description: 'SEO and metadata settings' },
      { label: "Social Sharing", path: "/admin/social-sharing", description: 'Social media sharing config' },
      { label: "Link Health", path: "/admin/link-health", description: "Broken link detection" },
    ],
  },
  {
    title: "Compliance & Legal",
    icon: Shield,
    items: [
      { label: "Legal", path: "/admin/legal", description: 'Legal policies and documents' },
      { label: "Unified Compliance Audit", path: "/admin/unified-compliance", description: "Cross-regulation compliance" },
      { label: "CIPA Compliance", path: "/admin/cipa", description: "Internet filtering compliance" },
      { label: "State Compliance", path: "/admin/state-compliance", description: "State reporting requirements" },
      { label: "Law Enforcement", path: "/admin/law-enforcement", description: 'Law enforcement request handling' },
      { label: "Ban Tracker", path: "/admin/ban-tracker", description: 'Book challenge and ban tracking' },
      { label: "Public Records", path: "/admin/public-records", description: "Public records requests" },
    ],
  },
  {
    title: "Analytics & Reports",
    icon: BarChart3,
    items: [
      { label: "Analytics Dashboard", path: "/admin/analytics", description: 'Usage statistics, sharing, and trends' },
      { label: "Financial Reports", path: "/admin/financial", description: 'Budget and financial data' },
      { label: "Annual Reports", path: "/admin/annual-reports", description: "Yearly performance reports" },
    ],
  },
  {
    title: "Board & Finance",
    icon: Settings,
    items: [
      { label: "Board Management", path: "/admin/board", description: 'Board members and meetings' },
      { label: "Strategic Planning", path: "/admin/strategic", description: 'Strategic goals and initiatives' },
      { label: "Treasury", path: "/admin/treasurer", description: 'Treasury, fund management, and oversight' },
    ],
  },
  {
    title: "System & Monitoring",
    icon: Cpu,
    items: [
      { label: "System Health", path: "/admin/system-health", description: 'Server and service health checks' },
      { label: "Monitoring", path: "/admin/monitoring", description: 'Performance monitoring and API status' },
      { label: "Cache Metrics", path: "/admin/cache", description: 'Cache hit rates and memory usage' },
      { label: "Virus Scanning", path: "/admin/virus-scan", description: 'File upload scanning config' },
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
    <AdminLayout title="Settings Hub">
      <div className="bg-gradient-to-r from-brand-accent/10 to-brand-accent/5 dark:from-earth-800 dark:to-earth-700 border-b border-brand-border dark:border-earth-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-brand-dark dark:text-brand-cream">
                Settings Hub
              </h1>
              <p className="text-brand-dark/70 dark:text-brand-cream/70 mt-1">
                {totalItems} settings across {SETTINGS_CATEGORIES.length} categories
              </p>
            </div>
          </div>

          {/* Search */}
          <div className="mt-4 relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-dark/40 dark:text-brand-cream/40" />
            <input
              type="text"
              placeholder="Search settings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-brand-border dark:border-earth-600 bg-white dark:bg-earth-700 text-brand-dark dark:text-brand-cream placeholder:text-brand-dark/40 dark:placeholder:text-brand-cream/40 focus:outline-none focus:ring-2 focus:ring-brand-accent/50"
            />
            {searchQuery && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-brand-dark/50 dark:text-brand-cream/50">
                {filteredItems} result{filteredItems !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {filteredCategories.length === 0 ? (
          <div className="text-center py-12">
            <Search className="w-12 h-12 mx-auto text-brand-dark/20 dark:text-brand-cream/20" />
            <p className="mt-4 text-brand-dark/60 dark:text-brand-cream/60">
              No settings match &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              onClick={() => setSearchQuery("")}
              className="mt-2 text-brand-accent hover:underline text-sm"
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
                  className="bg-white dark:bg-earth-800 border border-brand-border dark:border-earth-700 rounded-xl overflow-hidden"
                >
                  <div className="px-5 py-4 border-b border-brand-border dark:border-earth-700 flex items-center gap-3">
                    <div className="bg-brand-accent/10 dark:bg-brand-accent/20 p-2 rounded-lg">
                      <Icon className="w-5 h-5 text-brand-accent" />
                    </div>
                    <div>
                      <h2 className="font-semibold text-brand-dark dark:text-brand-cream">
                        {category.title}
                      </h2>
                      <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50">
                        {category.items.length} setting{category.items.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                  <ul className="divide-y divide-brand-border/50 dark:divide-earth-700/50">
                    {category.items.map((item) => (
                      <li key={item.path}>
                        <Link
                          to={item.path}
                          className="flex items-center justify-between px-5 py-3 hover:bg-brand-cream/50 dark:hover:bg-earth-700/50 transition-colors group"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-brand-dark dark:text-brand-cream group-hover:text-brand-accent transition-colors">
                              {item.label}
                            </p>
                            <p className="text-xs text-brand-dark/50 dark:text-brand-cream/50 truncate">
                              {item.description}
                            </p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-brand-dark/30 dark:text-brand-cream/30 group-hover:text-brand-accent flex-shrink-0 ml-2 transition-colors" />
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
    </AdminLayout>
  );
}
