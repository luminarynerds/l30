/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Heart,
  ChevronRight,
  ChevronDown,
  Calendar,
  BookMarked,
  MessageSquare,
  BookOpen,
  ClipboardCheck,
  Handshake,
  Award,
  Home,
  ArrowRightLeft,
  Package,
  DoorOpen,
  Scale,
  GraduationCap,
  Target,
  ScrollText,
  Clock,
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

const LIBRARY_CATEGORIES: HubCategory[] = [
  {
    title: "Programs",
    items: [
      { label: "Events", path: "/staff/events", description: "Browse and manage library events", icon: Calendar, featureFlag: "events_enabled" },
      { label: "Reading Programs", path: "/staff/admin/reading-programs", description: "Reading challenges and tracking", icon: BookMarked, featureFlag: "reading_programs_enabled" },
      { label: "Author AMAs", path: "/staff/admin/amas", description: "Author Q&A sessions", icon: MessageSquare, featureFlag: "ama_enabled" },
      { label: "Book Clubs", path: "/staff/admin/book-clubs", description: "Club management and scheduling", icon: BookOpen, featureFlag: "book_clubs_enabled" },
      { label: "Storytime", path: "/staff/storytime", description: "Storytime sessions and planning", icon: BookOpen, featureFlag: "storytime_enabled" },
      { label: "Program Planning", path: "/staff/program-planning", description: "Plan and coordinate programs", icon: ClipboardCheck, featureFlag: "events_enabled" },
      { label: "Partnership Tiers", path: "/staff/admin/partnership-tiers", description: "Community partner levels", icon: Handshake, featureFlag: "reading_programs_enabled" },
      { label: "Reading Ambassadors", path: "/staff/admin/reading-ambassadors", description: "Volunteer reader program", icon: Award, featureFlag: "reading_programs_enabled" },
      { label: "Reading Bundles", path: "/staff/admin/reading-bundles", description: "Curated book bundles", icon: BookOpen, featureFlag: "reading_programs_enabled" },
      { label: "Event Management", path: "/staff/admin/events", description: "Admin event configuration", icon: Calendar, featureFlag: "events_enabled" },
    ],
  },
  {
    title: "Services",
    items: [
      { label: "Home Delivery", path: "/staff/home-delivery", description: "Homebound patron delivery service", icon: Home, featureFlag: "home_delivery_enabled" },
      { label: "Interlibrary Loan", path: "/staff/interlibrary-loan", description: "Borrow and lend between libraries", icon: ArrowRightLeft, featureFlag: "ill_enabled" },
      { label: "Makerspace", path: "/staff/makerspace", description: "Equipment and workshop scheduling", icon: Package, featureFlag: "makerspace_enabled" },
      { label: "Rooms", path: "/staff/rooms", description: "Meeting room reservations", icon: DoorOpen, featureFlag: "meeting_rooms_enabled" },
      { label: "Legal Help", path: "/staff/admin/legal", description: "Legal aid clinics and resources", icon: Scale, featureFlag: "legal_services_enabled" },
    ],
  },
  {
    title: "Team",
    items: [
      { label: "Training", path: "/staff/training", description: "Staff training modules", icon: GraduationCap, featureFlag: "training_modules_enabled" },
      { label: "My Goals", path: "/staff/strategic", description: "Personal strategic goals", icon: Target, featureFlag: "board_features_enabled" },
      { label: "Message Board", path: "/staff/message-board", description: "Internal staff communication", icon: ScrollText, featureFlag: "staff_wellness_enabled" },
      { label: "Shift Swap", path: "/staff/shift-swap", description: "Trade shifts with colleagues", icon: Clock, featureFlag: "staff_scheduling_enabled" },
    ],
  },
  {
    title: "Learning Platform",
    items: [
      { label: "Learning Paths", path: "/staff/admin/learning-paths", description: "Guided learning sequences", icon: GraduationCap, featureFlag: "learning_platform_enabled" },
      { label: "Courses", path: "/staff/admin/courses", description: "Course catalog management", icon: BookOpen, featureFlag: "learning_platform_enabled" },
      { label: "Sessions", path: "/staff/admin/sessions", description: "Schedule learning sessions", icon: Clock, featureFlag: "learning_platform_enabled" },
    ],
  },
];

export default function LibraryHubPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const { isFeatureEnabled } = useOrganizationFeatures();

  const isSearching = searchQuery.trim().length > 0;

  // Filter by feature flags first, then by search
  const enabledCategories = useMemo(() => {
    return LIBRARY_CATEGORIES.map((cat) => ({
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
      title="Library Hub"
      subtitle={`${totalItems} items across ${enabledCategories.length} categories`}
      icon={<Heart className="w-7 h-7 text-lsc-rose" />}
    >
      <div className="mb-6 relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60" />
        <input
          type="text"
          placeholder="Search library..."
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
              No items match &ldquo;{searchQuery}&rdquo;
            </p>
            <button onClick={() => setSearchQuery("")} className="mt-2 text-lsc-rose hover:underline text-sm">
              Clear search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCategories.map((category) => {
              const isOpen = isSearching || expanded.has(category.title);
              return (
                <div key={category.title} className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.title)}
                    className="w-full px-5 py-4 flex items-center gap-3 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors text-left"
                    aria-expanded={isOpen}
                  >
                    <div className="bg-lsc-rose/10 dark:bg-lsc-rose/20 p-2 rounded-lg flex-shrink-0">
                      <Heart className="w-5 h-5 text-lsc-rose" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{category.title}</h2>
                      <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
                        {category.items.length} item{category.items.length !== 1 ? "s" : ""}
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
                      {category.items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <li key={item.path}>
                            <Link to={item.path} className="flex items-center justify-between px-5 py-3 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors group">
                              <div className="flex items-center gap-3 min-w-0">
                                <Icon className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors">{item.label}</p>
                                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50 truncate">{item.description}</p>
                                </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-rose flex-shrink-0 ml-2 transition-colors" />
                            </Link>
                          </li>
                        );
                      })}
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
