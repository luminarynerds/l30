/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Building2,
  ChevronRight,
  ChevronDown,
  Users,
  Calendar,
  ScrollText,
  Gavel,
  FileText,
  MessageSquare,
  Wallet,
  Target,
  ClipboardCheck,
} from "lucide-react";
import { AdminShell } from '../components/shells';

interface HubItem {
  label: string;
  path: string;
  description: string;
  icon: React.ElementType;
}

interface HubCategory {
  title: string;
  items: HubItem[];
}

const BOARD_CATEGORIES: HubCategory[] = [
  {
    title: "Public Governance",
    items: [
      { label: "Members", path: "/board/members", description: "Board member directory and bios", icon: Users },
      { label: "Meetings", path: "/board/meetings", description: "Upcoming and past board meetings", icon: Calendar },
      { label: "Minutes", path: "/board/minutes", description: "Approved meeting minutes", icon: ScrollText },
      { label: "Motions", path: "/board/motions", description: "Motions, votes, and resolutions", icon: Gavel },
      { label: "Committees", path: "/board/committees", description: "Standing and ad hoc committees", icon: Building2 },
      { label: "Documents", path: "/board/documents", description: "Policies, bylaws, and public documents", icon: FileText },
      { label: "Public Comments", path: "/board/public-comments", description: "Community feedback on board items", icon: MessageSquare },
    ],
  },
  {
    title: "Administration",
    items: [
      { label: "Board Management", path: "/staff/admin/board", description: "Manage members, terms, and roles", icon: Building2 },
      { label: "Treasurer", path: "/staff/admin/board-treasurer", description: "Treasury, fund oversight, and financial controls", icon: Wallet },
      { label: "Strategic Planning", path: "/staff/admin/strategic", description: "Goals, initiatives, and progress tracking", icon: Target },
      { label: "Financial Reports", path: "/staff/admin/financial", description: "Budget and financial data", icon: FileText },
      { label: "Annual Reports", path: "/staff/admin/annual-reports", description: "Yearly performance summaries", icon: FileText },
    ],
  },
  {
    title: "Reports",
    items: [
      { label: "Report Generator", path: "/board/reports", description: "Build custom board reports", icon: ClipboardCheck },
      { label: "Templates", path: "/board/reports/templates", description: "Reusable report templates", icon: FileText },
      { label: "Schedules", path: "/board/reports/schedules", description: "Automated report delivery schedules", icon: Calendar },
    ],
  },
];

export default function BoardHubPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const isSearching = searchQuery.trim().length > 0;

  const filteredCategories = useMemo(() => {
    if (!isSearching) return BOARD_CATEGORIES;
    const query = searchQuery.toLowerCase();
    return BOARD_CATEGORIES.map((category) => ({
      ...category,
      items: category.items.filter(
        (item) =>
          item.label.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          category.title.toLowerCase().includes(query)
      ),
    })).filter((category) => category.items.length > 0);
  }, [searchQuery, isSearching]);

  const totalItems = BOARD_CATEGORIES.reduce((sum, c) => sum + c.items.length, 0);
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
      title="Board Hub"
      subtitle={`${totalItems} items across ${BOARD_CATEGORIES.length} categories`}
      icon={<Building2 className="w-7 h-7 text-lsc-orange" />}
    >
      <div className="mb-6 relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60" />
        <input
          type="text"
          placeholder="Search board..."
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

      <div>
        {filteredCategories.length === 0 ? (
          <div className="text-center py-12">
            <Search className="w-12 h-12 mx-auto text-lsc-dark/20 dark:text-lsc-cream/20" />
            <p className="mt-4 text-lsc-dark/70 dark:text-lsc-cream/60">
              No items match &ldquo;{searchQuery}&rdquo;
            </p>
            <button onClick={() => setSearchQuery("")} className="mt-2 text-lsc-orange hover:underline text-sm">
              Clear search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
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
                    <div className="bg-lsc-orange/10 dark:bg-lsc-orange/20 p-2 rounded-lg flex-shrink-0">
                      <Building2 className="w-5 h-5 text-lsc-orange" />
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
                                  <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-orange transition-colors">{item.label}</p>
                                  <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50 truncate">{item.description}</p>
                                </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-orange flex-shrink-0 ml-2 transition-colors" />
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
