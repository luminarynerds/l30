/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import {
  Heart,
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
import NavigationHub, { type HubCategory } from "../components/navigation/NavigationHub";
import HubStatusStrip from "../components/navigation/HubStatusStrip";

const LIBRARY_CATEGORIES: HubCategory[] = [
  {
    id: "programs",
    title: "Programs",
    icon: Heart,
    items: [
      { label: "Events", to: "/staff/events", description: "Browse and manage library events", icon: Calendar, featureFlag: "events_enabled" },
      { label: "Reading Programs", to: "/staff/admin/reading-programs", description: "Reading challenges and tracking", icon: BookMarked, featureFlag: "reading_programs_enabled" },
      { label: "Author AMAs", to: "/staff/admin/amas", description: "Author Q&A sessions", icon: MessageSquare, featureFlag: "ama_enabled" },
      { label: "Book Clubs", to: "/staff/admin/book-clubs", description: "Club management and scheduling", icon: BookOpen, featureFlag: "book_clubs_enabled" },
      { label: "Storytime", to: "/staff/storytime", description: "Storytime sessions and planning", icon: BookOpen, featureFlag: "storytime_enabled" },
      { label: "Program Planning", to: "/staff/program-planning", description: "Plan and coordinate programs", icon: ClipboardCheck, featureFlag: "events_enabled" },
      { label: "Partnership Tiers", to: "/staff/admin/partnership-tiers", description: "Community partner levels", icon: Handshake, featureFlag: "reading_programs_enabled" },
      { label: "Reading Ambassadors", to: "/staff/admin/reading-ambassadors", description: "Volunteer reader program", icon: Award, featureFlag: "reading_programs_enabled" },
      { label: "Reading Bundles", to: "/staff/admin/reading-bundles", description: "Curated book bundles", icon: BookOpen, featureFlag: "reading_programs_enabled" },
      { label: "Event Management", to: "/staff/admin/events", description: "Admin event configuration", icon: Calendar, featureFlag: "events_enabled" },
    ],
  },
  {
    id: "services",
    title: "Services",
    icon: Heart,
    items: [
      { label: "Home Delivery", to: "/staff/home-delivery", description: "Homebound patron delivery service", icon: Home, featureFlag: "home_delivery_enabled" },
      { label: "Interlibrary Loan", to: "/staff/interlibrary-loan", description: "Borrow and lend between libraries", icon: ArrowRightLeft, featureFlag: "ill_enabled" },
      { label: "Makerspace", to: "/staff/makerspace", description: "Equipment and workshop scheduling", icon: Package, featureFlag: "makerspace_enabled" },
      { label: "Rooms", to: "/staff/rooms", description: "Meeting room reservations", icon: DoorOpen, featureFlag: "meeting_rooms_enabled" },
      { label: "Legal Help", to: "/staff/admin/legal", description: "Legal aid clinics and resources", icon: Scale, featureFlag: "legal_services_enabled" },
    ],
  },
  {
    id: "team",
    title: "Team",
    icon: Heart,
    items: [
      { label: "Training", to: "/staff/training", description: "Staff training modules", icon: GraduationCap, featureFlag: "training_modules_enabled" },
      { label: "My Goals", to: "/staff/strategic", description: "Personal strategic goals", icon: Target, featureFlag: "board_features_enabled" },
      { label: "Message Board", to: "/staff/message-board", description: "Internal staff communication", icon: ScrollText, featureFlag: "staff_wellness_enabled" },
      { label: "Shift Swap", to: "/staff/shift-swap", description: "Trade shifts with colleagues", icon: Clock, featureFlag: "staff_scheduling_enabled" },
    ],
  },
  {
    id: "learning-platform",
    title: "Learning Platform",
    icon: Heart,
    items: [
      { label: "Learning Paths", to: "/staff/admin/learning-paths", description: "Guided learning sequences", icon: GraduationCap, featureFlag: "learning_platform_enabled" },
      { label: "Courses", to: "/staff/admin/courses", description: "Course catalog management", icon: BookOpen, featureFlag: "learning_platform_enabled" },
      { label: "Sessions", to: "/staff/admin/sessions", description: "Schedule learning sessions", icon: Clock, featureFlag: "learning_platform_enabled" },
    ],
  },
];

export default function LibraryHubPage() {
  return (
    <NavigationHub
      title="Library Hub"
      icon={<Heart className="w-7 h-7 text-lsc-rose" />}
      categories={LIBRARY_CATEGORIES}
      searchPlaceholder="Search library..."
      persistExpansion
      beforeGrid={<HubStatusStrip hubSlug="library-hub" className="mb-2" />}
    />
  );
}
