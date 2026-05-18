/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  Building2,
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
import NavigationHub, { type HubCategory } from "../components/navigation/NavigationHub";

const BOARD_CATEGORIES: HubCategory[] = [
  {
    id: "public-governance",
    title: "Public Governance",
    icon: Building2,
    items: [
      { label: "Members", to: "/board/members", description: "Board member directory and bios", icon: Users },
      { label: "Meetings", to: "/board/meetings", description: "Upcoming and past board meetings", icon: Calendar },
      { label: "Minutes", to: "/board/minutes", description: "Approved meeting minutes", icon: ScrollText },
      { label: "Motions", to: "/board/motions", description: "Motions, votes, and resolutions", icon: Gavel },
      { label: "Committees", to: "/board/committees", description: "Standing and ad hoc committees", icon: Building2 },
      { label: "Documents", to: "/board/documents", description: "Policies, bylaws, and public documents", icon: FileText },
      { label: "Public Comments", to: "/board/public-comments", description: "Community feedback on board items", icon: MessageSquare },
    ],
  },
  {
    id: "administration",
    title: "Administration",
    icon: Building2,
    items: [
      { label: "Board Management", to: "/staff/admin/board", description: "Manage members, terms, and roles", icon: Building2 },
      { label: "Treasurer", to: "/staff/admin/board-treasurer", description: "Treasury, fund oversight, and financial controls", icon: Wallet },
      { label: "Strategic Planning", to: "/staff/admin/strategic", description: "Goals, initiatives, and progress tracking", icon: Target },
      { label: "Financial Reports", to: "/staff/admin/financial", description: "Budget and financial data", icon: FileText },
      { label: "Annual Reports", to: "/staff/admin/annual-reports", description: "Yearly performance summaries", icon: FileText },
    ],
  },
  {
    id: "reports",
    title: "Reports",
    icon: Building2,
    items: [
      { label: "Report Generator", to: "/board/reports", description: "Build custom board reports", icon: ClipboardCheck },
      { label: "Templates", to: "/board/reports/templates", description: "Reusable report templates", icon: FileText },
      { label: "Schedules", to: "/board/reports/schedules", description: "Automated report delivery schedules", icon: Calendar },
    ],
  },
];

export default function BoardHubPage() {
  return (
    <NavigationHub
      title="Board Hub"
      icon={<Building2 className="w-7 h-7 text-lsc-rose" />}
      categories={BOARD_CATEGORIES}
      searchPlaceholder="Search board..."
      columns={3}
      persistExpansion
    />
  );
}
