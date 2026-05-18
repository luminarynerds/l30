/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Library, ChevronRight, ChevronDown,
  BookPlus, ShoppingCart, Package, ScanLine, History, Newspaper,
  ListChecks, BookMarked, BookOpen, ClipboardCheck, Leaf, Wrench,
} from "lucide-react";
import { AdminShell } from '../components/shells';
import { useOrganizationFeatures, type OrganizationFeatures } from '../contexts/OrganizationFeaturesContext';
import UnifiedCollectionSearch from '../components/collection/UnifiedCollectionSearch';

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
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const { isFeatureEnabled } = useOrganizationFeatures();

  const enabledCategories = useMemo(() => {
    return COLLECTION_CATEGORIES.map((cat) => ({
      ...cat,
      items: cat.items.filter((item) => !item.featureFlag || isFeatureEnabled(item.featureFlag)),
    })).filter((cat) => cat.items.length > 0);
  }, [isFeatureEnabled]);

  const totalItems = enabledCategories.reduce((sum, c) => sum + c.items.length, 0);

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
      icon={<Library className="w-7 h-7 text-lsc-rose" />}
    >
      <UnifiedCollectionSearch />
      <div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {enabledCategories.map((category) => {
            const isOpen = expanded.has(category.title);
              return (
                <div key={category.title} className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
                  <button type="button" onClick={() => toggleCategory(category.title)} className="w-full px-5 py-4 flex items-center gap-3 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors text-left" aria-expanded={isOpen}>
                    <div className="bg-lsc-rose/10 dark:bg-lsc-rose/20 p-2 rounded-lg flex-shrink-0"><Library className="w-5 h-5 text-lsc-rose" /></div>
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
      </div>
    </AdminShell>
  );
}
