/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  Library,
  BookPlus, ShoppingCart, Package, ScanLine, History, Newspaper,
  ListChecks, BookMarked, BookOpen, ClipboardCheck, Leaf, Wrench,
} from "lucide-react";
import NavigationHub, { type HubCategory } from "../components/navigation/NavigationHub";
import UnifiedCollectionSearch from "../components/collection/UnifiedCollectionSearch";

const COLLECTION_CATEGORIES: HubCategory[] = [
  {
    id: "catalog",
    title: "Catalog",
    icon: Library,
    items: [
      { label: "Cataloging", to: "/staff/cataloging", description: "Create and edit bibliographic records", icon: BookPlus },
      { label: "Acquisitions", to: "/staff/acquisition", description: "Vendors, funds, and purchase orders", icon: ShoppingCart, featureFlag: "acquisition_enabled" },
      { label: "Inventory", to: "/staff/inventory", description: "Barcode scanning and inventory counts", icon: Package },
      { label: "Shelf Reading", to: "/staff/shelf-reading", description: "Verify shelf order accuracy", icon: ScanLine },
      { label: "Item Lifecycle", to: "/staff/lifecycle", description: "Track items from acquisition to withdrawal", icon: History },
      { label: "Serials", to: "/staff/admin/serials", description: "Magazine and journal subscriptions", icon: Newspaper, featureFlag: "serials_enabled" },
    ],
  },
  {
    id: "management",
    title: "Management",
    icon: Library,
    items: [
      { label: "Staff Picks", to: "/staff/picks", description: "Curate staff recommendation displays", icon: ListChecks },
      { label: "Reading Lists", to: "/staff/reading-lists", description: "Themed reading lists for patrons", icon: BookMarked },
      { label: "Curated Shelves", to: "/staff/curated-shelves", description: "Rotating display collections", icon: BookOpen },
      { label: "Processing Queue", to: "/staff/processing", description: "New items awaiting processing", icon: ClipboardCheck, featureFlag: "processing_queue_enabled" },
      { label: "Weeding", to: "/staff/weeding", description: "Collection maintenance and deselection", icon: Leaf },
      { label: "Repair Queue", to: "/staff/repair-queue", description: "Damaged item triage with cost-benefit analysis", icon: Wrench },
    ],
  },
];

export default function CollectionHubPage() {
  return (
    <NavigationHub
      title="Collection Hub"
      icon={<Library className="w-7 h-7 text-lsc-rose" />}
      categories={COLLECTION_CATEGORIES}
      beforeGrid={<UnifiedCollectionSearch />}
      persistExpansion
    />
  );
}
