/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search, CornerDownLeft,
  X, Clock, BookOpen, Users, Settings, BarChart3,
  ArrowRightLeft, ShoppingCart, GraduationCap, Radio,
  AlertTriangle, Wrench, Inbox, Shield, Package, TrendingUp,
  FileText, DollarSign, Truck, Star, Flag, MessageSquare,
  Printer, Scale, Lock, Database, Mail, Phone, Globe, Tag,
  ClipboardList, Layers, Music, Video, Heart, Award, MapPin,
  Briefcase, Cpu, Eye, Filter, Home, Key, Link,
  List, Monitor, PenTool, Sliders, Terminal,
  UserCheck, UserPlus, Zap, Calendar, BarChart2
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useOrganizationFeatures, type OrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { t } from '@/i18n'

const ICON_MAP: Record<string, React.ElementType> = {
  ArrowRightLeft, Users, BookOpen, Package, BarChart3, TrendingUp,
  Clock, ShoppingCart, GraduationCap, Radio, AlertTriangle,
  Wrench, Inbox, Settings, Shield,
  FileText, DollarSign, Truck, Star, Flag, MessageSquare,
  Printer, Scale, Lock, Database, Mail, Phone, Globe, Tag,
  ClipboardList, Layers, Music, Video, Heart, Award, MapPin,
  Briefcase, Cpu, Eye, Filter, Home, Key, Link,
  List, Monitor, PenTool, Sliders, Terminal,
  UserCheck, UserPlus, Zap, Calendar, BarChart2, Search,
}

interface CommandItem {
  id: string
  label: string
  description?: string
  category: 'navigation' | 'action' | 'patron' | 'catalog'
  url: string
  icon?: string
  keywords?: string[]
  featureFlag?: string
}

// Static staff navigation commands
const STAFF_COMMANDS: CommandItem[] = [
  // Core circulation
  { id: 'nav-circulation', label: 'Circulation', description: 'Manage checkouts and returns', category: 'navigation', url: '/staff/circulation', icon: 'ArrowRightLeft' },
  { id: 'nav-checkout-streamlined', label: 'Streamlined Checkout', description: 'Fast checkout mode', category: 'navigation', url: '/staff/checkout/streamlined', icon: 'ArrowRightLeft' },
  { id: 'nav-holds', label: 'Hold Shelf', description: 'Manage hold shelf', category: 'navigation', url: '/staff/holds/shelf', icon: 'Clock' },
  { id: 'nav-book-drop', label: 'Book Drop', description: 'Book drop processing', category: 'navigation', url: '/staff/book-drop', icon: 'Inbox' },
  { id: 'nav-book-drop-fast', label: 'Book Drop Fast Process', description: 'Rapid book drop processing queue', category: 'navigation', url: '/staff/book-drop/fast-process', icon: 'Inbox', keywords: ['fast', 'quick', 'return'] },
  { id: 'nav-fines', label: 'Fines', description: 'Manage patron fines and fees', category: 'navigation', url: '/staff/fines', icon: 'DollarSign', keywords: ['fees', 'overdue', 'payment'] },
  { id: 'nav-cash-drawer', label: 'Cash Drawer', description: 'Cash drawer management', category: 'navigation', url: '/staff/cash-drawer', icon: 'DollarSign', keywords: ['cash', 'money', 'drawer', 'payment'] },

  // Catalog
  { id: 'nav-cataloging', label: 'Cataloging', description: 'Catalog new items', category: 'navigation', url: '/staff/cataloging', icon: 'BookOpen' },
  { id: 'nav-manga-cataloging', label: 'Manga Cataloging', description: 'Catalog manga titles', category: 'navigation', url: '/staff/manga-cataloging', icon: 'BookOpen', keywords: ['manga', 'comics', 'graphic novel'] },
  { id: 'nav-comic-cataloging', label: 'Comic Cataloging', description: 'Catalog comic books and graphic novels', category: 'navigation', url: '/staff/comic-cataloging', icon: 'BookOpen', keywords: ['comics', 'graphic novel', 'manga'] },
  { id: 'nav-linked-data', label: 'Linked Data', description: 'Manage linked data and metadata', category: 'navigation', url: '/staff/linked-data', icon: 'Link', keywords: ['rdf', 'metadata', 'marc', 'bibframe'] },
  { id: 'nav-sparql', label: 'SPARQL Query', description: 'Run SPARQL queries against catalog data', category: 'navigation', url: '/staff/sparql', icon: 'Terminal', keywords: ['sparql', 'query', 'rdf', 'linked data'] },
  { id: 'nav-lcsh', label: 'LCSH Browser', description: 'Browse Library of Congress subject headings', category: 'navigation', url: '/staff/lcsh', icon: 'Tag', keywords: ['subject headings', 'lcsh', 'library of congress', 'classification'] },
  { id: 'nav-reading-review', label: 'Reading Review', description: 'Staff reading reviews and recommendations', category: 'navigation', url: '/staff/reading-review', icon: 'Star', keywords: ['review', 'reading', 'recommend'] },

  // Inventory & Collection
  { id: 'nav-inventory', label: 'Inventory', description: 'Manage library inventory', category: 'navigation', url: '/staff/inventory', icon: 'Package' },
  { id: 'nav-inventory-scan', label: 'Inventory Scan', description: 'Scan items for inventory audit', category: 'navigation', url: '/staff/inventory/scan', icon: 'Package', keywords: ['scan', 'barcode', 'audit'] },
  { id: 'nav-inventory-management', label: 'Inventory Management', description: 'Full inventory management dashboard', category: 'navigation', url: '/staff/inventory-management', icon: 'Package' },
  { id: 'nav-weeding', label: 'Weeding', description: 'Collection weeding and deselection', category: 'navigation', url: '/staff/weeding', icon: 'Filter', keywords: ['deselect', 'withdraw', 'discard', 'collection'] },
  { id: 'nav-processing', label: 'Processing', description: 'Item processing and preparation', category: 'navigation', url: '/staff/processing', icon: 'Layers', keywords: ['label', 'prepare', 'new items'] },
  { id: 'nav-lost-damaged', label: 'Lost & Damaged', description: 'Manage lost items', category: 'navigation', url: '/staff/lost-damaged', icon: 'AlertTriangle' },
  { id: 'nav-reports-lost-damaged', label: 'Lost & Damaged Report', description: 'Reports on lost and damaged items', category: 'navigation', url: '/staff/reports/lost-damaged', icon: 'AlertTriangle', keywords: ['report', 'lost', 'damaged'] },
  { id: 'nav-lifecycle', label: 'Item Lifecycle', description: 'Track item lifecycle from acquisition to withdrawal', category: 'navigation', url: '/staff/lifecycle', icon: 'Layers', keywords: ['lifecycle', 'item', 'status', 'history'] },

  // Acquisitions & Ordering
  { id: 'nav-acquisition', label: 'Acquisitions', description: 'Purchase orders', category: 'navigation', url: '/staff/acquisition', icon: 'ShoppingCart' },
  { id: 'nav-selection-list', label: 'Selection List', description: 'Collection development selection list', category: 'navigation', url: '/staff/selection-list', icon: 'List', keywords: ['selection', 'wishlist', 'order', 'collection development'] },
  { id: 'nav-purchase-requests', label: 'Purchase Requests', description: 'Patron and staff purchase requests', category: 'navigation', url: '/staff/purchase-requests', icon: 'ShoppingCart', keywords: ['request', 'suggest', 'purchase'] },
  { id: 'nav-selectors', label: 'Selectors', description: 'Manage collection selectors and assignments', category: 'navigation', url: '/staff/selectors', icon: 'UserCheck', keywords: ['selector', 'subject specialist', 'collection'] },
  { id: 'nav-funds', label: 'Funds', description: 'Manage budget funds for acquisitions', category: 'navigation', url: '/staff/funds', icon: 'DollarSign', keywords: ['budget', 'fund', 'money', 'acquisitions'] },
  { id: 'nav-vendors', label: 'Vendors', description: 'Manage vendor accounts and contacts', category: 'navigation', url: '/staff/vendors', icon: 'Briefcase', keywords: ['vendor', 'supplier', 'distributor'] },
  { id: 'nav-donations', label: 'Donations', description: 'Manage donated materials', category: 'navigation', url: '/staff/donations', icon: 'Heart', keywords: ['donate', 'gift', 'donation'] },

  // Patrons
  { id: 'nav-patrons', label: 'Patron Management', description: 'Search and manage patrons', category: 'navigation', url: '/staff/patrons', icon: 'Users' },
  { id: 'nav-card-applications', label: 'Card Applications', description: 'Review and process new library card applications', category: 'navigation', url: '/staff/card-applications', icon: 'UserPlus', keywords: ['new card', 'application', 'registration', 'signup'] },
  { id: 'nav-patron-segmentation', label: 'Patron Segmentation', description: 'Segment patrons for outreach and analytics', category: 'navigation', url: '/staff/patron-segmentation', icon: 'Filter', keywords: ['segment', 'group', 'patron', 'demographics'] },
  { id: 'nav-cohorts', label: 'Cohorts', description: 'Manage patron cohorts and groups', category: 'navigation', url: '/staff/cohorts', icon: 'Users', keywords: ['group', 'cohort', 'patron'] },
  { id: 'nav-home-delivery', label: 'Home Delivery', description: 'Home delivery program management', category: 'navigation', url: '/staff/home-delivery', icon: 'Truck', keywords: ['delivery', 'homebound', 'outreach'], featureFlag: 'home_delivery_enabled' },
  { id: 'nav-home-delivery-deliveries', label: 'Home Delivery — Deliveries', description: 'Track active home deliveries', category: 'navigation', url: '/staff/home-delivery/deliveries', icon: 'Truck', keywords: ['delivery', 'homebound', 'route'], featureFlag: 'home_delivery_enabled' },
  { id: 'nav-home-delivery-volunteers', label: 'Home Delivery — Volunteers', description: 'Manage home delivery volunteers', category: 'navigation', url: '/staff/home-delivery/volunteers', icon: 'UserCheck', keywords: ['volunteer', 'delivery', 'homebound'], featureFlag: 'home_delivery_enabled' },
  { id: 'nav-home-delivery-reports', label: 'Home Delivery — Reports', description: 'Home delivery program reports', category: 'navigation', url: '/staff/home-delivery/reports', icon: 'Truck', keywords: ['delivery', 'report', 'homebound'], featureFlag: 'home_delivery_enabled' },

  // Reports & Analytics
  { id: 'nav-reports', label: 'Circulation Reports', description: 'View reports', category: 'navigation', url: '/staff/reports', icon: 'BarChart3' },
  { id: 'nav-reports-unified', label: 'Unified Reports', description: 'All reports in one place', category: 'navigation', url: '/staff/reports/unified', icon: 'BarChart3', keywords: ['report', 'unified', 'all'] },
  { id: 'nav-analytics', label: 'Analytics', description: 'System analytics', category: 'navigation', url: '/staff/analytics', icon: 'TrendingUp' },
  { id: 'nav-usage-statistics', label: 'Usage Statistics', description: 'Library usage and patron statistics', category: 'navigation', url: '/staff/usage-statistics', icon: 'BarChart2', keywords: ['statistics', 'usage', 'metrics'] },
  { id: 'nav-reports-makerspace', label: 'Makerspace Reports', description: 'Reports on makerspace usage', category: 'navigation', url: '/staff/reports/makerspace', icon: 'Wrench', keywords: ['makerspace', 'report'], featureFlag: 'makerspace_enabled' },
  { id: 'nav-reports-rooms', label: 'Room Booking Reports', description: 'Reports on room reservations', category: 'navigation', url: '/staff/reports/rooms', icon: 'BarChart2', keywords: ['room', 'report', 'booking'], featureFlag: 'meeting_rooms_enabled' },
  { id: 'nav-attendance', label: 'Attendance', description: 'Track program and event attendance', category: 'navigation', url: '/staff/attendance', icon: 'UserCheck', keywords: ['attendance', 'headcount', 'program'] },

  // Programs & Events
  { id: 'nav-program-planning', label: 'Program Planning', description: 'Plan programs with templates, budgets, and supplies', category: 'navigation', url: '/staff/program-planning', icon: 'ClipboardList', keywords: ['program', 'planning', 'template', 'budget', 'supplies', 'marketing', 'volunteer', 'evaluation'] },
  { id: 'nav-events', label: 'Events', description: 'Manage library events and programs', category: 'navigation', url: '/staff/events', icon: 'Calendar', keywords: ['event', 'program', 'calendar', 'schedule'], featureFlag: 'events_enabled' },
  { id: 'nav-rooms', label: 'Room Bookings', description: 'Manage meeting and study room reservations', category: 'navigation', url: '/staff/rooms', icon: 'MapPin', keywords: ['room', 'booking', 'reservation', 'meeting'], featureFlag: 'meeting_rooms_enabled' },
  { id: 'nav-outreach', label: 'Outreach', description: 'Community outreach programs and tracking', category: 'navigation', url: '/staff/outreach', icon: 'Globe', keywords: ['outreach', 'community', 'partnership'] },

  // Staff
  { id: 'nav-training', label: 'Staff Training', description: 'Training dashboard', category: 'navigation', url: '/staff/training', icon: 'GraduationCap' },
  { id: 'nav-strategic', label: 'Strategic Planning', description: 'Strategic plan goals and progress', category: 'navigation', url: '/staff/strategic', icon: 'TrendingUp', keywords: ['strategic', 'plan', 'goals', 'objectives'] },
  { id: 'nav-strategic-analytics', label: 'Strategic Analytics', description: 'Analytics for strategic plan metrics', category: 'navigation', url: '/staff/strategic/analytics', icon: 'TrendingUp', keywords: ['strategic', 'analytics', 'metrics'] },
  { id: 'nav-shift-swap', label: 'Shift Swap Board', description: 'Manage shift swaps', category: 'navigation', url: '/staff/shift-swap', icon: 'ArrowRightLeft' },
  { id: 'nav-workflows', label: 'Workflows', description: 'Workflow automation', category: 'navigation', url: '/staff/workflows', icon: 'Settings' },
  { id: 'nav-end-of-day', label: 'End of Day', description: 'End of day procedures', category: 'navigation', url: '/staff/end-of-day', icon: 'Clock' },
  { id: 'nav-end-of-shift', label: 'End of Shift', description: 'End of shift checklist and handoff', category: 'navigation', url: '/staff/end-of-shift', icon: 'Clock', keywords: ['shift', 'end', 'handoff', 'checklist'] },
  { id: 'nav-positivity', label: 'Positivity Hub', description: 'Track praise and wins', category: 'navigation', url: '/staff/positivity', icon: 'TrendingUp', keywords: ['praise', 'gratitude', 'win of the day', 'compliment'] },
  { id: 'nav-certifications', label: 'Certifications', description: 'Staff certifications and credentials', category: 'navigation', url: '/staff/certifications', icon: 'Award', keywords: ['certification', 'credential', 'badge', 'training'] },
  { id: 'nav-pto', label: 'PTO', description: 'Paid time off tracking', category: 'navigation', url: '/staff/pto', icon: 'Calendar', keywords: ['pto', 'vacation', 'time off', 'leave'] },
  { id: 'nav-message-board', label: 'Message Board', description: 'Staff message board and announcements', category: 'navigation', url: '/staff/message-board', icon: 'MessageSquare', keywords: ['message', 'announcement', 'bulletin', 'board'] },
  { id: 'nav-knowledge-base', label: 'Knowledge Base', description: 'Staff knowledge base and documentation', category: 'navigation', url: '/staff/knowledge-base', icon: 'BookOpen', keywords: ['knowledge', 'help', 'documentation', 'faq', 'wiki'] },
  { id: 'nav-directory', label: 'Staff Directory', description: 'Staff contact directory', category: 'navigation', url: '/staff/directory', icon: 'Users', keywords: ['directory', 'contact', 'staff', 'phone'] },

  // Safety & Emergency
  { id: 'nav-panic-alerts', label: 'Panic Alerts', description: 'Emergency panic alert system', category: 'navigation', url: '/staff/panic-alerts', icon: 'AlertTriangle', keywords: ['panic', 'emergency', 'alert', 'safety'] },
  { id: 'nav-medical-emergency', label: 'Medical Emergency', description: 'Medical emergency procedures and contacts', category: 'navigation', url: '/staff/medical-emergency', icon: 'AlertTriangle', keywords: ['medical', 'emergency', 'first aid', 'safety'] },

  // Content & Recommendations
  { id: 'nav-picks', label: 'Staff Picks', description: 'Manage staff reading picks', category: 'navigation', url: '/staff/picks', icon: 'Star', keywords: ['picks', 'recommend', 'featured', 'display'] },
  { id: 'nav-homepage', label: 'Homepage Management', description: 'Manage the public-facing homepage content', category: 'navigation', url: '/staff/homepage', icon: 'Home', keywords: ['homepage', 'content', 'featured', 'carousel'] },
  { id: 'nav-content-flags', label: 'Content Flags', description: 'Review flagged content', category: 'navigation', url: '/staff/content-flags', icon: 'Flag', keywords: ['flag', 'review', 'moderation', 'content'] },
  { id: 'nav-review-responses', label: 'Review Responses', description: 'Respond to patron reviews', category: 'navigation', url: '/staff/review-responses', icon: 'MessageSquare', keywords: ['review', 'response', 'reply', 'patron'] },
  { id: 'nav-book-challenges', label: 'Book Challenges', description: 'Manage book challenge requests', category: 'navigation', url: '/staff/book-challenges', icon: 'Flag', keywords: ['challenge', 'ban', 'reconsideration', 'intellectual freedom'], featureFlag: 'banned_books_tracking_enabled' },
  { id: 'nav-audiobooks-review', label: 'Audiobook Review', description: 'Review and curate audiobook titles', category: 'navigation', url: '/staff/audiobooks/review', icon: 'Music', keywords: ['audiobook', 'review', 'audio', 'listen'] },
  { id: 'nav-reference-chat', label: 'Reference Chat', description: 'Virtual reference chat with patrons', category: 'navigation', url: '/staff/reference-chat', icon: 'MessageSquare', keywords: ['reference', 'chat', 'virtual', 'patron'] },

  // Indie Platform
  { id: 'nav-indie-review', label: 'Indie Review', description: 'Review indie author submissions', category: 'navigation', url: '/staff/indie-review', icon: 'Star', keywords: ['indie', 'review', 'author', 'submission'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-authors', label: 'Indie Authors', description: 'Manage indie author accounts', category: 'navigation', url: '/staff/indie-authors', icon: 'PenTool', keywords: ['indie', 'author', 'self-published'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-content', label: 'Indie Content', description: 'Manage indie content library', category: 'navigation', url: '/staff/indie-content', icon: 'BookOpen', keywords: ['indie', 'content', 'ebook', 'self-published'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-analytics', label: 'Indie Analytics', description: 'Analytics for indie platform', category: 'navigation', url: '/staff/indie-analytics', icon: 'BarChart3', keywords: ['indie', 'analytics', 'stats'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-audit', label: 'Indie Audit', description: 'Audit indie platform activity', category: 'navigation', url: '/staff/indie-audit', icon: 'Eye', keywords: ['indie', 'audit', 'activity'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-cards', label: 'Indie Cards', description: 'Manage indie author cards and badges', category: 'navigation', url: '/staff/indie-cards', icon: 'Award', keywords: ['indie', 'card', 'badge'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-financials', label: 'Indie Financials', description: 'Indie platform financial management', category: 'navigation', url: '/staff/indie-financials', icon: 'DollarSign', keywords: ['indie', 'financial', 'payment', 'revenue'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-dmca', label: 'Indie DMCA', description: 'DMCA requests for indie content', category: 'navigation', url: '/staff/indie-dmca', icon: 'Scale', keywords: ['dmca', 'copyright', 'takedown', 'indie'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-verification', label: 'Indie Verification', description: 'Verify indie author identities', category: 'navigation', url: '/staff/indie-verification', icon: 'UserCheck', keywords: ['indie', 'verify', 'author', 'identity'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-downloads', label: 'Indie Downloads', description: 'Track indie content downloads', category: 'navigation', url: '/staff/indie-downloads', icon: 'TrendingUp', keywords: ['indie', 'download', 'stats'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-curation', label: 'Indie Curation', description: 'Curate indie content collections', category: 'navigation', url: '/staff/indie-curation', icon: 'List', keywords: ['indie', 'curation', 'collection', 'featured'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-editorial', label: 'Indie Editorial', description: 'Indie editorial reviews and highlights', category: 'navigation', url: '/staff/indie-editorial', icon: 'PenTool', keywords: ['indie', 'editorial', 'review', 'highlight'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-platform-settings', label: 'Indie Platform Settings', description: 'Configure the indie author platform', category: 'navigation', url: '/staff/indie-platform-settings', icon: 'Sliders', keywords: ['indie', 'settings', 'platform', 'configuration'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-indie-updates-queue', label: 'Indie Updates Queue', description: 'Queue of pending indie content updates', category: 'navigation', url: '/staff/indie-updates-queue', icon: 'List', keywords: ['indie', 'queue', 'updates', 'pending'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-author-applications', label: 'Author Applications', description: 'Review indie author applications', category: 'navigation', url: '/staff/author-applications', icon: 'UserPlus', keywords: ['author', 'application', 'indie', 'signup'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-author-amas', label: 'Author AMAs', description: 'Manage author Ask Me Anything sessions', category: 'navigation', url: '/staff/admin/amas', icon: 'MessageSquare', keywords: ['ama', 'ask', 'author', 'qa', 'question', 'answer', 'live'], featureFlag: 'ama_enabled' },
  { id: 'nav-amas-public', label: 'AMAs (Public)', description: 'Browse live author Q&A sessions', category: 'navigation', url: '/amas', icon: 'MessageSquare', keywords: ['ama', 'ask', 'author', 'qa', 'question', 'live'], featureFlag: 'ama_enabled' },

  // Equipment & Tech
  { id: 'nav-rfid', label: 'RFID Management', description: 'RFID operations', category: 'navigation', url: '/staff/rfid', icon: 'Radio' },
  { id: 'nav-sip2', label: 'SIP2 Terminal', description: 'SIP2 management', category: 'navigation', url: '/staff/sip2', icon: 'Radio' },
  { id: 'nav-streaming', label: 'Streaming', description: 'Manage streaming media services', category: 'navigation', url: '/staff/streaming', icon: 'Video', keywords: ['streaming', 'video', 'media', 'palace'], featureFlag: 'streaming_enabled' },
  { id: 'nav-makerspace', label: 'Makerspace', description: 'Makerspace management', category: 'navigation', url: '/staff/makerspace', icon: 'Wrench', featureFlag: 'makerspace_enabled' },
  { id: 'nav-equipment', label: 'Equipment', description: 'Manage library equipment checkout', category: 'navigation', url: '/staff/equipment', icon: 'Cpu', keywords: ['equipment', 'device', 'checkout', 'laptop', 'hotspot'] },
  { id: 'nav-print', label: 'Print Management', description: 'Manage print jobs and printers', category: 'navigation', url: '/staff/print', icon: 'Printer', keywords: ['print', 'printer', 'queue'] },

  // Marketing & Communications
  { id: 'nav-marketing', label: 'Marketing', description: 'Marketing campaigns and materials', category: 'navigation', url: '/staff/marketing', icon: 'Zap', keywords: ['marketing', 'campaign', 'promotion'] },
  { id: 'nav-marketing-hub', label: 'Marketing Hub', description: 'Centralized marketing hub', category: 'navigation', url: '/staff/marketing-hub', icon: 'Zap', keywords: ['marketing', 'hub', 'communications'] },

  // Compliance & Legal
  { id: 'nav-audit-logs', label: 'Audit Logs', description: 'System audit logs and activity history', category: 'navigation', url: '/staff/audit-logs', icon: 'Eye', keywords: ['audit', 'log', 'history', 'activity'] },
  { id: 'nav-audit-reversal', label: 'Audit Reversal', description: 'Reverse and correct audit entries', category: 'navigation', url: '/staff/audit-reversal', icon: 'ArrowRightLeft', keywords: ['audit', 'reversal', 'correct', 'undo'] },

  // Interlibrary Loan
  { id: 'nav-interlibrary-loan', label: 'Interlibrary Loan', description: 'Manage ILL requests and partner libraries', category: 'navigation', url: '/staff/interlibrary-loan', icon: 'ArrowRightLeft', keywords: ['ill', 'interlibrary', 'loan', 'borrow', 'lend', 'partner'], featureFlag: 'ill_enabled' },

  // Releases & Updates
  { id: 'nav-releases', label: 'Releases', description: 'View system release notes and changelog', category: 'navigation', url: '/staff/releases', icon: 'Tag', keywords: ['release', 'changelog', 'update', 'version'] },

  // Admin
  { id: 'nav-admin', label: 'Admin Dashboard', description: 'System administration', category: 'navigation', url: '/staff/admin', icon: 'Settings' },
  { id: 'nav-admin-dashboard', label: 'Admin — Dashboard', description: 'Admin overview dashboard', category: 'navigation', url: '/staff/admin/dashboard', icon: 'Monitor', keywords: ['admin', 'dashboard', 'overview'] },
  { id: 'nav-board', label: 'Board Management', description: 'Board governance', category: 'navigation', url: '/staff/admin/board', icon: 'Shield', featureFlag: 'board_features_enabled' },
  { id: 'nav-admin-users', label: 'Admin — User Management', description: 'Manage staff and admin users', category: 'navigation', url: '/staff/admin/users', icon: 'Users', keywords: ['admin', 'user', 'staff', 'account'] },
  { id: 'nav-admin-settings', label: 'Admin — Settings', description: 'General system settings', category: 'navigation', url: '/staff/admin/settings', icon: 'Settings', keywords: ['admin', 'settings', 'configuration'] },
  { id: 'nav-admin-site-settings', label: 'Admin — Site Settings', description: 'Public site configuration', category: 'navigation', url: '/staff/admin/site-settings', icon: 'Globe', keywords: ['admin', 'site', 'settings', 'public'] },
  { id: 'nav-admin-patron-settings', label: 'Admin — Patron Settings', description: 'Patron account configuration', category: 'navigation', url: '/staff/admin/patron-settings', icon: 'Users', keywords: ['admin', 'patron', 'settings'] },
  { id: 'nav-admin-circulation-rules', label: 'Admin — Circulation Rules', description: 'Configure checkout and loan rules', category: 'navigation', url: '/staff/admin/circulation-rules', icon: 'ArrowRightLeft', keywords: ['admin', 'circulation', 'rules', 'loan', 'policy'] },
  { id: 'nav-admin-ai', label: 'Admin — AI Settings', description: 'AI features configuration', category: 'navigation', url: '/staff/admin/ai', icon: 'Cpu', keywords: ['admin', 'ai', 'machine learning', 'settings'], featureFlag: 'ai_tools_enabled' },
  { id: 'nav-admin-semantic-search', label: 'Admin — Semantic Search', description: 'Semantic search configuration', category: 'navigation', url: '/staff/admin/semantic-search', icon: 'Search', keywords: ['admin', 'semantic', 'search', 'ai'] },
  { id: 'nav-admin-security', label: 'Admin — Security', description: 'Security settings and access control', category: 'navigation', url: '/staff/admin/security', icon: 'Lock', keywords: ['admin', 'security', 'access', 'permissions'] },
  { id: 'nav-admin-email-notifications', label: 'Admin — Email Notifications', description: 'Email notification settings', category: 'navigation', url: '/staff/admin/email-notifications', icon: 'Mail', keywords: ['admin', 'email', 'notification', 'alert'] },
  { id: 'nav-admin-mailchimp', label: 'Admin — Mailchimp', description: 'Mailchimp integration settings', category: 'navigation', url: '/staff/admin/mailchimp', icon: 'Mail', keywords: ['admin', 'mailchimp', 'email', 'marketing'] },
  { id: 'nav-admin-sms', label: 'Admin — SMS', description: 'SMS notification settings', category: 'navigation', url: '/staff/admin/sms', icon: 'Phone', keywords: ['admin', 'sms', 'text', 'notification'] },
  { id: 'nav-admin-sip2', label: 'Admin — SIP2 Settings', description: 'SIP2 protocol configuration', category: 'navigation', url: '/staff/admin/sip2', icon: 'Radio', keywords: ['admin', 'sip2', 'protocol', 'self-checkout'] },
  { id: 'nav-admin-edi', label: 'Admin — EDI', description: 'EDI ordering configuration', category: 'navigation', url: '/staff/admin/edi', icon: 'ArrowRightLeft', keywords: ['admin', 'edi', 'ordering', 'acquisitions'] },
  { id: 'nav-admin-z3950', label: 'Admin — Z39.50', description: 'Z39.50 server configuration', category: 'navigation', url: '/staff/admin/z3950', icon: 'Database', keywords: ['admin', 'z3950', 'catalog', 'protocol'] },
  { id: 'nav-admin-storage', label: 'Admin — Storage', description: 'File storage configuration', category: 'navigation', url: '/staff/admin/storage', icon: 'Database', keywords: ['admin', 'storage', 'files', 'disk'] },
  { id: 'nav-admin-scheduler', label: 'Admin — Scheduler', description: 'Scheduled job management', category: 'navigation', url: '/staff/admin/scheduler', icon: 'Clock', keywords: ['admin', 'scheduler', 'cron', 'jobs', 'scheduled'] },
  { id: 'nav-admin-api-status', label: 'Admin — API Status', description: 'Third-party API health status', category: 'navigation', url: '/staff/admin/api-status', icon: 'Zap', keywords: ['admin', 'api', 'status', 'health'] },
  { id: 'nav-admin-monitoring', label: 'Admin — Monitoring', description: 'System monitoring and alerts', category: 'navigation', url: '/staff/admin/monitoring', icon: 'Monitor', keywords: ['admin', 'monitoring', 'alerts', 'uptime'] },
  { id: 'nav-admin-system-health', label: 'Admin — System Health', description: 'System health dashboard', category: 'navigation', url: '/staff/admin/system-health', icon: 'Cpu', keywords: ['admin', 'system', 'health', 'performance'] },
  { id: 'nav-admin-databases', label: 'Admin — Databases', description: 'Database management and status', category: 'navigation', url: '/staff/admin/databases', icon: 'Database', keywords: ['admin', 'database', 'db', 'postgres'] },
  { id: 'nav-admin-search-engine', label: 'Admin — Search Engine', description: 'Search engine configuration', category: 'navigation', url: '/staff/admin/search-engine', icon: 'Search', keywords: ['admin', 'search', 'engine', 'index'] },
  { id: 'nav-admin-cipa', label: 'Admin — CIPA', description: 'CIPA compliance settings', category: 'navigation', url: '/staff/admin/cipa', icon: 'Shield', keywords: ['admin', 'cipa', 'compliance', 'filter', 'children'] },
  { id: 'nav-admin-law-enforcement', label: 'Admin — Law Enforcement', description: 'Law enforcement request handling', category: 'navigation', url: '/staff/admin/law-enforcement', icon: 'Scale', keywords: ['admin', 'law enforcement', 'legal', 'request', 'subpoena'] },
  { id: 'nav-admin-public-records', label: 'Admin — Public Records', description: 'Public records request management', category: 'navigation', url: '/staff/admin/public-records', icon: 'FileText', keywords: ['admin', 'public records', 'foia', 'request'] },
  { id: 'nav-admin-state-compliance', label: 'Admin — State Compliance', description: 'State compliance reporting', category: 'navigation', url: '/staff/admin/state-compliance', icon: 'Scale', keywords: ['admin', 'state', 'compliance', 'reporting'] },
  { id: 'nav-admin-legal', label: 'Admin — Legal', description: 'Legal policies and documents', category: 'navigation', url: '/staff/admin/legal', icon: 'Scale', keywords: ['admin', 'legal', 'policy', 'terms'] },
  { id: 'nav-admin-dmca', label: 'Admin — DMCA', description: 'DMCA policy and request management', category: 'navigation', url: '/staff/admin/dmca', icon: 'Scale', keywords: ['admin', 'dmca', 'copyright', 'takedown'] },
  { id: 'nav-admin-ban-tracker', label: 'Admin — Ban Tracker', description: 'Track patron bans and suspensions', category: 'navigation', url: '/staff/admin/ban-tracker', icon: 'Lock', keywords: ['admin', 'ban', 'suspend', 'patron'] },
  { id: 'nav-admin-home-delivery-settings', label: 'Admin — Home Delivery Settings', description: 'Configure home delivery program', category: 'navigation', url: '/staff/admin/home-delivery-settings', icon: 'Truck', keywords: ['admin', 'home delivery', 'settings', 'homebound'], featureFlag: 'home_delivery_enabled' },
  { id: 'nav-admin-personalization', label: 'Admin — Personalization', description: 'Patron personalization settings', category: 'navigation', url: '/staff/admin/personalization', icon: 'Sliders', keywords: ['admin', 'personalization', 'recommendations', 'patron'] },
  { id: 'nav-admin-reading-programs', label: 'Admin — Reading Programs', description: 'Reading program configuration', category: 'navigation', url: '/staff/admin/reading-programs', icon: 'BookOpen', keywords: ['admin', 'reading', 'program', 'summer reading'], featureFlag: 'reading_programs_enabled' },
  { id: 'nav-admin-about-us', label: 'Admin — About Us', description: 'Manage About Us page content', category: 'navigation', url: '/staff/admin/about-us', icon: 'Home', keywords: ['admin', 'about', 'content', 'page'] },
  { id: 'nav-admin-indie-settings', label: 'Admin — Indie Settings', description: 'Indie author platform settings', category: 'navigation', url: '/staff/admin/indie-settings', icon: 'Sliders', keywords: ['admin', 'indie', 'settings', 'platform'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-admin-financials', label: 'Admin — Financials', description: 'Financial reporting and administration', category: 'navigation', url: '/staff/admin/financials', icon: 'DollarSign', keywords: ['admin', 'financial', 'budget', 'reporting'] },
  { id: 'nav-admin-recommendations', label: 'Admin — Recommendations', description: 'Recommendation engine settings', category: 'navigation', url: '/staff/admin/recommendations', icon: 'Star', keywords: ['admin', 'recommendations', 'engine', 'ai'] },
  { id: 'nav-admin-indie-tax', label: 'Admin — Indie Tax', description: 'Indie platform tax configuration', category: 'navigation', url: '/staff/admin/indie-tax', icon: 'DollarSign', keywords: ['admin', 'indie', 'tax', 'financial'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-admin-cache-metrics', label: 'Admin — Cache Metrics', description: 'Cache performance metrics', category: 'navigation', url: '/staff/admin/cache-metrics', icon: 'Cpu', keywords: ['admin', 'cache', 'metrics', 'performance'] },
  { id: 'nav-admin-link-health', label: 'Admin — Link Health', description: 'Monitor link health and broken links', category: 'navigation', url: '/staff/admin/link-health', icon: 'Link', keywords: ['admin', 'link', 'health', 'broken', '404'] },
  { id: 'nav-admin-system-limits', label: 'Admin — System Limits', description: 'Configure system limits and quotas', category: 'navigation', url: '/staff/admin/system-limits', icon: 'Sliders', keywords: ['admin', 'limits', 'quota', 'system'] },
  { id: 'nav-admin-training-pipeline', label: 'Admin — Training Pipeline', description: 'Staff training pipeline configuration', category: 'navigation', url: '/staff/admin/training-pipeline', icon: 'GraduationCap', keywords: ['admin', 'training', 'pipeline', 'staff'] },
  { id: 'nav-admin-meta-tags', label: 'Admin — Meta Tags', description: 'SEO meta tag management', category: 'navigation', url: '/staff/admin/meta-tags', icon: 'Tag', keywords: ['admin', 'meta', 'seo', 'tags'] },
  { id: 'nav-admin-social', label: 'Admin — Social Media', description: 'Social media integration settings', category: 'navigation', url: '/staff/admin/social', icon: 'Globe', keywords: ['admin', 'social', 'media', 'integration'] },
  { id: 'nav-admin-sharing-analytics', label: 'Admin — Sharing Analytics', description: 'Content sharing analytics', category: 'navigation', url: '/staff/admin/sharing-analytics', icon: 'BarChart2', keywords: ['admin', 'sharing', 'analytics', 'social'] },
  { id: 'nav-admin-organization', label: 'Admin — Organization', description: 'Library organization settings', category: 'navigation', url: '/staff/admin/organization', icon: 'Briefcase', keywords: ['admin', 'organization', 'library', 'settings'] },
  { id: 'nav-admin-staff-settings', label: 'Admin — Staff Settings', description: 'Staff-facing feature configuration', category: 'navigation', url: '/staff/admin/staff-settings', icon: 'Settings', keywords: ['admin', 'staff', 'settings', 'configuration'] },
  { id: 'nav-admin-audiobooks', label: 'Admin — Audiobooks', description: 'Audiobook service configuration', category: 'navigation', url: '/staff/admin/audiobooks', icon: 'Music', keywords: ['admin', 'audiobooks', 'audio', 'settings'], featureFlag: 'indie_platform_enabled' },
  { id: 'nav-admin-migration-wizard', label: 'Admin — Migration Wizard', description: 'Data migration tools', category: 'navigation', url: '/staff/admin/migration-wizard', icon: 'Database', keywords: ['admin', 'migration', 'data', 'import', 'export'] },
]

function fuzzyMatch(query: string, text: string): boolean {
  const q = query.toLowerCase()
  const t = text.toLowerCase()
  if (t.includes(q)) return true
  // Word boundary match
  const words = t.split(/\s+/)
  return words.some(w => w.startsWith(q))
}

interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps): React.ReactElement | null {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { isFeatureEnabled } = useOrganizationFeatures()
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const isStaffUser = Boolean(user && ['staff', 'admin', 'super_admin', 'director'].includes(user.role))
  const availableCommands = STAFF_COMMANDS.filter(cmd =>
    !cmd.featureFlag || isFeatureEnabled(cmd.featureFlag as keyof OrganizationFeatures)
  )

  // Get recent commands from localStorage
  const getRecentCommands = useCallback((): string[] => {
    try {
      const stored = localStorage.getItem('lsc-command-palette-recent')
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  }, [])

  const saveRecentCommand = useCallback((commandId: string) => {
    try {
      const recent = getRecentCommands()
      const updated = [commandId, ...recent.filter(id => id !== commandId)].slice(0, 5)
      localStorage.setItem('lsc-command-palette-recent', JSON.stringify(updated))
    } catch {
      // Ignore storage errors
    }
  }, [getRecentCommands])

  // Filter commands based on query
  const filteredCommands = query.trim()
    ? availableCommands.filter(cmd =>
        fuzzyMatch(query, cmd.label) ||
        fuzzyMatch(query, cmd.description || '') ||
        (cmd.keywords || []).some(kw => fuzzyMatch(query, kw))
      )
    : (() => {
        const recentIds = getRecentCommands()
        const recentCommands = recentIds
          .map(id => availableCommands.find(cmd => cmd.id === id))
          .filter(Boolean) as CommandItem[]
        return recentCommands.length > 0 ? recentCommands : availableCommands.slice(0, 8)
      })()

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setSelectedIndex(prev => Math.min(prev + 1, filteredCommands.length - 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setSelectedIndex(prev => Math.max(prev - 1, 0))
        break
      case 'Enter':
        e.preventDefault()
        if (filteredCommands[selectedIndex]) {
          const cmd = filteredCommands[selectedIndex]
          saveRecentCommand(cmd.id)
          navigate(cmd.url)
          onClose()
        }
        break
      case 'Escape':
        e.preventDefault()
        onClose()
        break
    }
  }, [filteredCommands, selectedIndex, navigate, onClose, saveRecentCommand])

  // Scroll selected item into view
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const items = list.querySelectorAll('[data-command-item]')
    items[selectedIndex]?.scrollIntoView({ block: 'nearest' })
  }, [selectedIndex])

  if (!isOpen || !isStaffUser) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-[100] motion-safe:animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Palette */}
      <div
        className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-xl z-[101] motion-safe:animate-scale-in"
        role="dialog"
        aria-label={t('aria.commandPalette.commandPalette')}
        aria-modal="true"
      >
        <div className="bg-white dark:bg-earth-800 rounded-xl shadow-lg border border-lsc-border dark:border-earth-700 overflow-hidden">
          {/* Search Input */}
          <div className="flex items-center gap-3 px-4 border-b border-lsc-border dark:border-earth-700">
            <Search className="w-5 h-5 text-lsc-dark/40 dark:text-lsc-cream/70 flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={'Search pages, patrons, or catalog items...'}
              aria-label={'Search pages, patrons, or catalog items'}
              className="flex-1 py-4 bg-transparent text-lsc-dark dark:text-lsc-cream placeholder-earth-500 dark:placeholder-earth-500 focus:outline-none text-base"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors"
              aria-label={t('aria.commandPalette.closeCommandPalette')}
            >
              <X className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70" />
            </button>
          </div>

          {/* Results List */}
          <div
            ref={listRef}
            className="max-h-[360px] overflow-y-auto py-2"
            role="listbox"
            aria-label={t('aria.commandPalette.commandResults')}
          >
            {filteredCommands.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-lsc-dark/50 dark:text-lsc-cream/70">
                  No results for "{query}"
                </p>
              </div>
            ) : (
              <>
                {!query.trim() && (
                  <div className="px-4 py-1.5">
                    <span className="text-xs font-medium text-lsc-dark/40 dark:text-lsc-cream/70 uppercase tracking-wider">
                      {getRecentCommands().length > 0 ? 'Recent' : 'Quick Access'}
                    </span>
                  </div>
                )}
                {filteredCommands.map((cmd, index) => {
                  const IconComponent = ICON_MAP[cmd.icon || ''] || BookOpen
                  const isSelected = index === selectedIndex
                  return (
                    <button
                      key={cmd.id}
                      data-command-item
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        saveRecentCommand(cmd.id)
                        navigate(cmd.url)
                        onClose()
                      }}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                        isSelected
                          ? 'bg-lsc-orange/10 dark:bg-lsc-orange/20'
                          : 'hover:bg-lsc-cream/50 dark:hover:bg-earth-700/50'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        isSelected ? 'bg-lsc-orange/20' : 'bg-lsc-cream dark:bg-earth-700'
                      }`}>
                        <IconComponent className={`w-4 h-4 ${
                          isSelected ? 'text-lsc-orange' : 'text-lsc-dark/50 dark:text-lsc-cream/70'
                        }`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${
                          isSelected ? 'text-lsc-orange' : 'text-lsc-dark dark:text-lsc-cream'
                        }`} title={cmd.label}>
                          {cmd.label}
                        </p>
                        {cmd.description && (
                          <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/70 truncate" title={cmd.description}>
                            {cmd.description}
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <div className="flex items-center gap-1 text-xs text-lsc-dark/40 dark:text-lsc-cream/70">
                          <CornerDownLeft className="w-3 h-3" />
                          <span>Enter</span>
                        </div>
                      )}
                    </button>
                  )
                })}
              </>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-lsc-border dark:border-earth-700 bg-lsc-cream/50 dark:bg-earth-900/50">
            <div className="flex items-center gap-4 text-xs text-lsc-dark/40 dark:text-lsc-cream/70">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-earth-700 rounded border border-lsc-border dark:border-earth-500 font-mono text-xs">↑↓</kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-earth-700 rounded border border-lsc-border dark:border-earth-500 font-mono text-xs">↵</kbd>
                Open
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-white dark:bg-earth-700 rounded border border-lsc-border dark:border-earth-500 font-mono text-xs">Esc</kbd>
                Close
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
