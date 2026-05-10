/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Search, Library, ChevronRight, ChevronDown, BarChart3,
  BookPlus, ShoppingCart, Package, ScanLine, History, Newspaper,
  ListChecks, BookMarked, BookOpen, ClipboardCheck, Leaf, Wrench,
} from "lucide-react";
import { AdminShell } from '../components/shells';
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext';

interface HubItem {
  label: string;
  path: string;
  description: string;
  icon: React.ElementType;
  featureFlag?: string;
}

interface HubCategory {
  title: string;
  items: HubItem[];
}

const COLLECTION_CATEGORIES: HubCategory[] = [
  {
    title: "Catalog",
    items: [
      { label: "Cataloging", path: "/staff/cataloging", description: "Create and edit bibliographic records", icon: BookPlus },
      { label: "Acquisitions", path: "/staff/acquisition", description: "Vendors, funds, and purchase orders", icon: ShoppingCart, featureFlag: "acquisition_enabled" },
      { label: "Inventory", path: "/staff/inventory", description: "Barcode scanning and inventory counts", icon: Package },
      { label: "Shelf Reading", path: "/staff/shelf-reading", description: "Verify shelf order accuracy", icon: ScanLine },
      { label: "Item Lifecycle", path: "/staff/lifecycle", description: "Track items from acquisition to withdrawal", icon: History },
      { label: "Serials", path: "/staff/admin/serials", description: "Magazine and journal subscriptions", icon: Newspaper, featureFlag: "serials_enabled" },
    ],
  },
  {
    title: "Management",
    items: [
      { label: "Staff Picks", path: "/staff/picks", description: "Curate staff recommendation displays", icon: ListChecks },
      { label: "Reading Lists", path: "/staff/reading-lists", description: "Themed reading lists for patrons", icon: BookMarked },
      { label: "Curated Shelves", path: "/staff/curated-shelves", description: "Rotating display collections", icon: BookOpen },
      { label: "Processing Queue", path: "/staff/processing", description: "New items awaiting processing", icon: ClipboardCheck, featureFlag: "processing_queue_enabled" },
      { label: "Weeding", path: "/staff/weeding", description: "Collection maintenance and deselection", icon: Leaf },
      { label: "Repair Queue", path: "/staff/repair-queue", description: "Damaged item triage with cost-benefit analysis", icon: Wrench },
    ],
  },
];

export default function CollectionHubPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const { isFeatureEnabled } = useOrganizationFeatures();

  const isSearching = searchQuery.trim().length > 0;

  const enabledCategories = useMemo(() => {
    return COLLECTION_CATEGORIES.map((cat) => ({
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
      title="Collection Hub"
      subtitle={`${totalItems} items across ${enabledCategories.length} categories`}
      icon={<Library className="w-7 h-7 text-lsc-orange" />}
    >
      <div className="mb-6 relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60" />
        <input
          type="text"
          placeholder="Search collection..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/70 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-orange/50"
        />
        {isSearching && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
            {filteredItems} result{filteredItems !== 1 ? "s" : ""}
          </span>
        )}
      </div>
      <Link
        to="/staff/collection-dashboard"
        className="mb-6 flex items-center gap-3 px-5 py-4 rounded-xl border border-lsc-orange/30 bg-lsc-orange/5 dark:bg-lsc-orange/10 hover:border-lsc-orange/50 transition-colors group"
      >
        <div className="bg-lsc-orange/10 dark:bg-lsc-orange/20 p-2 rounded-lg flex-shrink-0">
          <BarChart3 className="w-5 h-5 text-lsc-orange" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Collection Intelligence</p>
          <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">Health overview, alerts, and recent activity across all modules</p>
        </div>
        <ChevronRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/30 group-hover:text-lsc-orange transition-colors flex-shrink-0" />
      </Link>
      <div>
        {filteredCategories.length === 0 ? (
          <div className="text-center py-12">
            <Search className="w-12 h-12 mx-auto text-lsc-dark/20 dark:text-lsc-cream/20" />
            <p className="mt-4 text-lsc-dark/70 dark:text-lsc-cream/60">No items match &ldquo;{searchQuery}&rdquo;</p>
            <button onClick={() => setSearchQuery("")} className="mt-2 text-lsc-orange hover:underline text-sm">Clear search</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCategories.map((category) => {
              const isOpen = isSearching || expanded.has(category.title);
              return (
                <div key={category.title} className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
                  <button type="button" onClick={() => toggleCategory(category.title)} className="w-full px-5 py-4 flex items-center gap-3 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors text-left" aria-expanded={isOpen}>
                    <div className="bg-lsc-orange/10 dark:bg-lsc-orange/20 p-2 rounded-lg flex-shrink-0"><Library className="w-5 h-5 text-lsc-orange" /></div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{category.title}</h2>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">{category.items.length} item{category.items.length !== 1 ? "s" : ""}</p>
                    </div>
                    {isOpen ? <ChevronDown className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" /> : <ChevronRight className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" />}
                  </button>
                  {isOpen && (
                    <ul className="border-t border-lsc-border dark:border-earth-700 divide-y divide-lsc-border/50 dark:divide-earth-700/50">
                      {category.items.map((item) => { const Icon = item.icon; return (
                        <li key={item.path}><Link to={item.path} className="flex items-center justify-between px-5 py-3 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors group">
                          <div className="flex items-center gap-3 min-w-0"><Icon className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" /><div className="min-w-0"><p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange transition-colors">{item.label}</p><p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50 truncate">{item.description}</p></div></div>
                          <ChevronRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-orange flex-shrink-0 ml-2 transition-colors" />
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
