/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  Zap,
  ArrowRightLeft, Users, Package, Wallet, FileText, Shield,
} from "lucide-react";
import NavigationHub, { type HubCategory } from "../components/navigation/NavigationHub";

const FRONT_DESK_CATEGORIES: HubCategory[] = [
  {
    id: "circulation",
    title: "Circulation",
    icon: Zap,
    items: [
      { label: "Circulation", to: "/staff/circulation", description: "Check out, return, and renew items", icon: ArrowRightLeft },
      { label: "Fast Checkout", to: "/staff/checkout/streamlined", description: "Streamlined barcode-scan checkout", icon: Zap },
      { label: "Patrons", to: "/staff/patrons", description: "Look up and manage patron accounts", icon: Users },
      { label: "Holds Shelf", to: "/staff/holds/shelf", description: "Items ready for patron pickup", icon: Package },
      { label: "Book Drop", to: "/staff/book-drop", description: "Process returned items", icon: ArrowRightLeft },
    ],
  },
  {
    id: "operations",
    title: "Operations",
    icon: Zap,
    items: [
      { label: "Cash Drawer", to: "/staff/cash-drawer", description: "Payment processing and reconciliation", icon: Wallet },
      { label: "Blog", to: "/staff/blog", description: "Create and manage blog posts", icon: FileText },
      { label: "Lost & Found", to: "/staff/found-items", description: "Track found patron items", icon: Package },
      { label: "Panic Alert", to: "/staff/panic-alerts", description: "Staff safety alert system", icon: Shield, featureFlag: "emergency_services_enabled" },
    ],
  },
];

export default function FrontDeskHubPage() {
  return (
    <NavigationHub
      title="Front Desk Hub"
      icon={<Zap className="w-7 h-7 text-lsc-rose" />}
      categories={FRONT_DESK_CATEGORIES}
      searchPlaceholder="Search front desk..."
      itemNoun={{ singular: "tool", plural: "tools" }}
      persistExpansion
    />
  );
}
