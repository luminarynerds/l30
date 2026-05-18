/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Search, Zap, ChevronRight, ChevronDown,
  ArrowRightLeft, Users, Package, Wallet, FileText, Shield,
} from "lucide-react";
import { AdminShell } from '../components/shells';
import { useOrganizationFeatures, type OrganizationFeatures } from '../contexts/OrganizationFeaturesContext';

interface HubItem {
  label: string;
  path: string;
  description: string;
  icon: React.ElementType;
  featureFlag?: keyof OrganizationFeatures;
}

interface HubCategory {
  title: string;
  items: HubItem[];
}

const FRONT_DESK_CATEGORIES: HubCategory[] = [
  {
    title: "Circulation",
    items: [
      { label: "Circulation", path: "/staff/circulation", description: "Check out, return, and renew items", icon: ArrowRightLeft },
      { label: "Fast Checkout", path: "/staff/checkout/streamlined", description: "Streamlined barcode-scan checkout", icon: Zap },
      { label: "Patrons", path: "/staff/patrons", description: "Look up and manage patron accounts", icon: Users },
      { label: "Holds Shelf", path: "/staff/holds/shelf", description: "Items ready for patron pickup", icon: Package },
      { label: "Book Drop", path: "/staff/book-drop", description: "Process returned items", icon: ArrowRightLeft },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Cash Drawer", path: "/staff/cash-drawer", description: "Payment processing and reconciliation", icon: Wallet },
      { label: "Blog", path: "/staff/blog", description: "Create and manage blog posts", icon: FileText },
      { label: "Lost & Found", path: "/staff/found-items", description: "Track found patron items", icon: Package },
      { label: "Panic Alert", path: "/staff/panic-alerts", description: "Staff safety alert system", icon: Shield, featureFlag: "emergency_services_enabled" },
    ],
  },
];

export default function FrontDeskHubPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const { isFeatureEnabled } = useOrganizationFeatures();

  const isSearching = searchQuery.trim().length > 0;

  const enabledCategories = useMemo(() => {
    return FRONT_DESK_CATEGORIES.map((cat) => ({
      ...cat,
      items: cat.items.filter((item) => !item.featureFlag || isFeatureEnabled(item.featureFlag)),
    })).filter((cat) => cat.items.length > 0);
  }, [isFeatureEnabled]);

  const filteredCategories = useMemo(() => {
    if (!isSearching) return enabledCategories;
    const query = searchQuery.toLowerCase();
    return enabledCategories.map((category) => ({
      ...category,
      items: category.items.filter(
        (item) =>
          item.label.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          category.title.toLowerCase().includes(query)
      ),
    })).filter((category) => category.items.length > 0);
  }, [searchQuery, isSearching, enabledCategories]);

  const totalItems = enabledCategories.reduce((sum, c) => sum + c.items.length, 0);
  const filteredItems = filteredCategories.reduce((sum, c) => sum + c.items.length, 0);

  const toggleCategory = (title: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  };

  return (
    <AdminShell
      title="Front Desk Hub"
      subtitle={`${totalItems} tools across ${enabledCategories.length} categories`}
      icon={<Zap className="w-7 h-7 text-lsc-rose" />}
    >
      <div className="mb-6 relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60" />
        <input
          type="text"
          placeholder="Search front desk..."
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
            <p className="mt-4 text-lsc-dark/70 dark:text-lsc-cream/60">No tools match &ldquo;{searchQuery}&rdquo;</p>
            <button onClick={() => setSearchQuery("")} className="mt-2 text-lsc-rose hover:underline text-sm">Clear search</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCategories.map((category) => {
              const isOpen = isSearching || expanded.has(category.title);
              return (
                <div key={category.title} className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
                  <button type="button" onClick={() => toggleCategory(category.title)} className="w-full px-5 py-4 flex items-center gap-3 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors text-left" aria-expanded={isOpen}>
                    <div className="bg-lsc-rose/10 dark:bg-lsc-rose/20 p-2 rounded-lg flex-shrink-0"><Zap className="w-5 h-5 text-lsc-rose" /></div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{category.title}</h2>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">{category.items.length} tool{category.items.length !== 1 ? "s" : ""}</p>
                    </div>
                    {isOpen ? <ChevronDown className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" />}
                  </button>
                  {isOpen && (
                    <ul className="border-t border-lsc-border dark:border-earth-700 divide-y divide-lsc-border/50 dark:divide-earth-700/50">
                      {category.items.map((item) => { const Icon = item.icon; return (
                        <li key={item.path}><Link to={item.path} className="flex items-center justify-between px-5 py-3 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors group">
                          <div className="flex items-center gap-3 min-w-0"><Icon className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" /><div className="min-w-0"><p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors">{item.label}</p><p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50 truncate">{item.description}</p></div></div>
                          <ChevronRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-rose flex-shrink-0 ml-2 transition-colors" />
                        </Link></li>
                      ); })}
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
