/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useMemo, useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Search, ChevronRight, ChevronDown, Star,
  ArrowRightLeft, AlertTriangle, Wallet, DollarSign,
  Users, UserCheck, Package, Leaf,
  Truck, DoorOpen, Wrench,
  FileText, Building2, TrendingUp, BarChart3,
  PlayCircle, BookOpen, Activity, Layers,
  Shield, MapPin, ShieldCheck, Eye, Globe,
  Share2, LineChart, Layers3, GraduationCap,
  PieChart, ScrollText, Calendar, Sparkles, HeartHandshake,
} from "lucide-react";
import { AdminShell } from "../../components/shells";
import ReportScheduleModal from "../../components/reports/ReportScheduleModal";

interface ReportItem {
  label: string;
  path: string;
  description: string;
  icon: React.ElementType;
  keywords?: string[];
}

interface ReportCategory {
  title: string;
  icon: React.ElementType;
  items: ReportItem[];
}

const STORAGE_KEY = "l30-report-hub-favorites";

const REPORT_CATEGORIES: ReportCategory[] = [
  {
    title: "Circulation",
    icon: ArrowRightLeft,
    items: [
      { label: "Circulation Reports", path: "/staff/reports", description: "Checkouts, returns, and transaction trends", icon: ArrowRightLeft, keywords: ["checkout", "return", "transaction"] },
      { label: "Overdue & Lost/Damaged", path: "/staff/reports/lost-damaged", description: "Overdue items, lost materials, and damage claims", icon: AlertTriangle, keywords: ["overdue", "lost", "damaged", "missing"] },
      { label: "Streaming Reports", path: "/staff/streaming/reports", description: "Digital streaming usage and engagement", icon: PlayCircle, keywords: ["streaming", "digital", "media"] },
      { label: "Unified Reports", path: "/staff/reports/unified", description: "Cross-module consolidated reporting", icon: Layers, keywords: ["unified", "combined", "consolidated"] },
    ],
  },
  {
    title: "Financial",
    icon: Wallet,
    items: [
      { label: "Financial Reports", path: "/staff/admin/financial", description: "Revenue, expenses, and budget tracking", icon: Wallet, keywords: ["budget", "revenue", "expense", "money"] },
      { label: "Fine Management", path: "/staff/fines", description: "Fine assessment, waivers, and collection rates", icon: DollarSign, keywords: ["fine", "fee", "waiver", "payment"] },
      { label: "Treasurer Dashboard", path: "/staff/admin/treasurer", description: "Cash management and reconciliation", icon: DollarSign, keywords: ["treasurer", "cash", "reconciliation"] },
    ],
  },
  {
    title: "Patrons",
    icon: Users,
    items: [
      { label: "Patron Segmentation", path: "/staff/patron-segmentation", description: "Demographic and usage cohort breakdowns", icon: Users, keywords: ["patron", "demographic", "segment"] },
      { label: "Usage Statistics", path: "/staff/usage-statistics", description: "Patron activity and engagement metrics", icon: Activity, keywords: ["usage", "activity", "engagement"] },
      { label: "Journey Analytics", path: "/staff/admin/analytics/journeys", description: "Patron journey mapping and touchpoints", icon: UserCheck, keywords: ["journey", "funnel", "touchpoint"] },
      { label: "Cohort Analysis", path: "/staff/analytics/cohorts", description: "Retention and engagement by patron cohort", icon: PieChart, keywords: ["cohort", "retention", "lifecycle"] },
      { label: "Sharing Analytics", path: "/staff/admin/analytics/sharing", description: "Social shares, referrals, and outbound links", icon: Share2, keywords: ["sharing", "social", "referral"] },
      { label: "Predictive Analytics", path: "/staff/admin/analytics/predictive", description: "Forecasts for circulation, demand, and engagement", icon: Sparkles, keywords: ["predictive", "forecast", "ml", "model"] },
    ],
  },
  {
    title: "Collection",
    icon: Package,
    items: [
      { label: "Inventory Reports", path: "/staff/inventory-management", description: "Inventory counts, discrepancies, and status", icon: Package, keywords: ["inventory", "count", "barcode"] },
      { label: "Weeding Analysis", path: "/staff/weeding", description: "Collection maintenance and deselection criteria", icon: Leaf, keywords: ["weed", "deselect", "withdraw"] },
      { label: "Collection Analytics", path: "/staff/collection-analytics", description: "Format, subject, and turnover analysis", icon: LineChart, keywords: ["collection", "turnover", "format"] },
      { label: "Collection Dashboard", path: "/staff/collection-dashboard", description: "Overview of collection health and gaps", icon: Layers3, keywords: ["collection", "health", "overview"] },
    ],
  },
  {
    title: "Operations",
    icon: Wrench,
    items: [
      { label: "Home Delivery Reports", path: "/staff/home-delivery/reports", description: "Delivery routes, volumes, and volunteer stats", icon: Truck, keywords: ["delivery", "homebound", "route", "volunteer"] },
      { label: "Room Reservation Reports", path: "/staff/reports/rooms", description: "Meeting room utilization and booking trends", icon: DoorOpen, keywords: ["room", "reservation", "booking", "meeting"] },
      { label: "Makerspace Reports", path: "/staff/reports/makerspace", description: "Equipment usage, project counts, and safety logs", icon: Wrench, keywords: ["makerspace", "equipment", "maker"] },
      { label: "Custom Report Builder", path: "/staff/custom-reports", description: "Build ad-hoc reports across modules", icon: Layers, keywords: ["custom", "ad-hoc", "builder"] },
      { label: "Report Audit Log", path: "/staff/reports/audit-log", description: "Who ran what report, when, and exports issued", icon: ScrollText, keywords: ["audit", "log", "history", "export"] },
    ],
  },
  {
    title: "Compliance & State Reporting",
    icon: Shield,
    items: [
      { label: "Compliance Dashboard", path: "/staff/admin/compliance", description: "Unified compliance status, violations, and deadlines", icon: ShieldCheck, keywords: ["compliance", "audit", "violation", "policy"] },
      { label: "State Compliance", path: "/staff/admin/compliance#state", description: "State library deadlines, statutes, and required reports", icon: MapPin, keywords: ["state", "library", "deadline", "report", "annual survey"] },
      { label: "CIPA Compliance", path: "/staff/admin/compliance#cipa", description: "Filtering status, bypasses, and CIPA reporting", icon: Eye, keywords: ["cipa", "filter", "internet", "child"] },
      { label: "Public Records", path: "/staff/admin/compliance#public-records", description: "Open records requests and disclosure tracking", icon: FileText, keywords: ["public records", "foia", "disclosure"] },
      { label: "Annual Reports", path: "/staff/admin/annual-reports", description: "Year-end summaries for stakeholders and funders", icon: FileText, keywords: ["annual", "yearly", "summary", "state"] },
    ],
  },
  {
    title: "Board Reporting",
    icon: Building2,
    items: [
      { label: "Board Reports", path: "/board/reports", description: "Board meeting packets and governance reports", icon: Building2, keywords: ["board", "governance", "trustee"] },
      { label: "Board Report Templates", path: "/board/reports/templates", description: "Reusable narrative and data templates", icon: FileText, keywords: ["board", "template", "report"] },
      { label: "Board Report Schedules", path: "/board/reports/schedules", description: "Automated board report delivery cadence", icon: Calendar, keywords: ["board", "schedule", "automated"] },
    ],
  },
  {
    title: "Strategic & Performance",
    icon: TrendingUp,
    items: [
      { label: "Strategic Analytics", path: "/staff/admin/strategic/analytics", description: "Strategic plan KPIs and goal tracking", icon: TrendingUp, keywords: ["strategic", "kpi", "goal", "plan"] },
      { label: "Analytics Dashboard", path: "/staff/admin/analytics", description: "System-wide analytics and data overview", icon: BarChart3, keywords: ["analytics", "dashboard", "overview"] },
      { label: "Staff Analytics", path: "/staff/analytics", description: "Staff performance and workload metrics", icon: Activity, keywords: ["staff", "performance", "workload"] },
      { label: "School Impact", path: "/staff/admin/school-impact", description: "School partnership outcomes and literacy impact", icon: BookOpen, keywords: ["school", "impact", "literacy", "education"] },
      { label: "Learning Analytics", path: "/learn/analytics", description: "Course completions, learner progress, and outcomes", icon: GraduationCap, keywords: ["learning", "course", "literacy", "completion"] },
      { label: "Website Analytics", path: "/staff/admin/website-analytics", description: "Public site traffic, sessions, and content performance", icon: Globe, keywords: ["website", "traffic", "seo", "public"] },
      { label: "Community Outcomes", path: "/staff/admin/community-outcomes", description: "Community impact outcomes and trends dashboard", icon: HeartHandshake, keywords: ["community", "outcomes", "impact", "trends"] },
    ],
  },
];

function loadFavorites(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return new Set(JSON.parse(raw));
  } catch { /* ignore */ }
  return new Set();
}

function saveFavorites(favs: Set<string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...favs]));
}

export default function ReportHubPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [favorites, setFavorites] = useState<Set<string>>(() => loadFavorites());
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);

  useEffect(() => { saveFavorites(favorites); }, [favorites]);

  const toggleFavorite = useCallback((path: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }, []);

  const isSearching = searchQuery.trim().length > 0;

  const allItems = useMemo(() => REPORT_CATEGORIES.flatMap((c) => c.items), []);

  const favoriteItems = useMemo(
    () => allItems.filter((item) => favorites.has(item.path)),
    [allItems, favorites],
  );

  const filteredCategories = useMemo(() => {
    if (!isSearching) return REPORT_CATEGORIES;
    const q = searchQuery.toLowerCase();
    return REPORT_CATEGORIES.map((cat) => ({
      ...cat,
      items: cat.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          cat.title.toLowerCase().includes(q) ||
          item.keywords?.some((kw) => kw.includes(q)),
      ),
    })).filter((cat) => cat.items.length > 0);
  }, [searchQuery, isSearching]);

  const totalItems = allItems.length;
  const filteredCount = filteredCategories.reduce((s, c) => s + c.items.length, 0);

  const toggleCategory = (title: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  };

  const renderItem = (item: ReportItem) => {
    const Icon = item.icon;
    const isFav = favorites.has(item.path);
    return (
      <li key={item.path}>
        <Link
          to={item.path}
          className="flex items-center justify-between px-5 py-3 hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50 transition-colors group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Icon className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream group-hover:text-lsc-rose transition-colors">
                {item.label}
              </p>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50 truncate">
                {item.description}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0 ml-2">
            <button
              type="button"
              onClick={(e) => toggleFavorite(item.path, e)}
              className="p-1 rounded hover:bg-lsc-cream dark:hover:bg-earth-600 transition-colors"
              aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
            >
              <Star
                className={`w-4 h-4 transition-colors ${isFav ? "fill-status-warning-400 text-status-warning-400" : "text-lsc-dark/20 dark:text-lsc-cream/20 group-hover:text-lsc-dark/40 dark:group-hover:text-lsc-cream/40"}`}
              />
            </button>
            <ChevronRight className="w-4 h-4 text-lsc-dark/30 dark:text-lsc-cream/60 group-hover:text-lsc-rose transition-colors" />
          </div>
        </Link>
      </li>
    );
  };

  return (
    <>
    <AdminShell
      title="Report Hub"
      subtitle={`${totalItems} reports across ${REPORT_CATEGORIES.length} categories`}
      icon={<BarChart3 className="w-7 h-7 text-lsc-rose" />}
      actions={
        <button
          type="button"
          onClick={() => setScheduleModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-lsc-rose text-white hover:bg-lsc-rose/90 transition-colors text-sm font-medium"
        >
          <Calendar className="w-4 h-4" />
          Schedule report
        </button>
      }
    >
      {/* Search */}
      <div className="mb-6 relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lsc-dark/70 dark:text-lsc-cream/60" />
        <input
          type="text"
          placeholder="Search reports..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream placeholder:text-lsc-dark/70 dark:placeholder:text-lsc-cream/40 focus:outline-none focus:ring-2 focus:ring-lsc-rose/50"
        />
        {isSearching && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-lsc-dark/70 dark:text-lsc-cream/50">
            {filteredCount} result{filteredCount !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Favorites */}
      {!isSearching && favoriteItems.length > 0 && (
        <div className="mb-6 bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
          <div className="px-5 py-4 flex items-center gap-3">
            <div className="bg-status-warning-100 dark:bg-status-warning-900/30 p-2 rounded-lg flex-shrink-0">
              <Star className="w-5 h-5 fill-status-warning-400 text-status-warning-400" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">Favorites</h2>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">{favoriteItems.length} saved report{favoriteItems.length !== 1 ? "s" : ""}</p>
            </div>
          </div>
          <ul className="border-t border-lsc-border dark:border-earth-700 divide-y divide-lsc-border/50 dark:divide-earth-700/50">
            {favoriteItems.map(renderItem)}
          </ul>
        </div>
      )}

      {/* Categories */}
      {filteredCategories.length === 0 ? (
        <div className="text-center py-12">
          <Search className="w-12 h-12 mx-auto text-lsc-dark/20 dark:text-lsc-cream/20" />
          <p className="mt-4 text-lsc-dark/70 dark:text-lsc-cream/60">No reports match &ldquo;{searchQuery}&rdquo;</p>
          <button onClick={() => setSearchQuery("")} className="mt-2 text-lsc-rose hover:underline text-sm">Clear search</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCategories.map((category) => {
            const CatIcon = category.icon;
            const isOpen = isSearching || !collapsed.has(category.title);
            return (
              <div key={category.title} className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleCategory(category.title)}
                  className="w-full px-5 py-4 flex items-center gap-3 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/30 transition-colors text-left"
                  aria-expanded={isOpen}
                >
                  <div className="bg-lsc-rose/10 dark:bg-lsc-rose/20 p-2 rounded-lg flex-shrink-0">
                    <CatIcon className="w-5 h-5 text-lsc-rose" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">{category.title}</h2>
                    <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/50">{category.items.length} report{category.items.length !== 1 ? "s" : ""}</p>
                  </div>
                  {isOpen
                    ? <ChevronDown className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" />
                    : <ChevronRight className="w-4 h-4 text-lsc-dark/40 dark:text-lsc-cream/40 flex-shrink-0" />}
                </button>
                {isOpen && (
                  <ul className="border-t border-lsc-border dark:border-earth-700 divide-y divide-lsc-border/50 dark:divide-earth-700/50">
                    {category.items.map(renderItem)}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AdminShell>
    <ReportScheduleModal
      isOpen={scheduleModalOpen}
      onClose={() => setScheduleModalOpen(false)}
    />
    </>
  );
}
