import React, { useState, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Settings, Users, ToggleRight, Zap, BookOpen, Database, BarChart3, Shield, ShieldAlert, Building2, Wallet, FileText, ShoppingCart, Palette, Target, Mail, Home, ChevronDown, ChevronRight, Activity, Server, MessageSquare, Share2, Route, DollarSign, PieChart, Clock, Lock, Monitor, Truck, Search, HardDrive, ShieldCheck, Upload } from 'lucide-react';
import { useOrganizationFeatures } from '../../contexts/OrganizationFeaturesContext';
import { clsx } from '../../utils/helpers';

interface AdminMenuItem {
  to: string;
  label: string;
  icon: React.ElementType;
}

interface AdminMenuGroup {
  id: string;
  label: string;
  icon: React.ElementType;
  items: AdminMenuItem[];
}

const adminMenuGroups: AdminMenuGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: Home,
    items: [
      { to: '/admin', label: 'Dashboard', icon: Home },
    ],
  },
  {
    id: 'configuration',
    label: 'Configuration',
    icon: Settings,
    items: [
      { to: '/admin/features', label: 'Feature Flags', icon: ToggleRight },
      { to: '/admin/personalization', label: 'Personalization Config', icon: Palette },
      { to: '/admin/email-notifications', label: 'Email Settings', icon: Mail },
      { to: '/admin/financial-config', label: 'Financial Config', icon: Wallet },
      { to: '/admin/site-settings', label: 'Site Settings', icon: Settings },
      { to: '/admin/system-limits', label: 'System Limits', icon: Target },
      { to: '/admin/security', label: 'Security', icon: Lock },
      { to: '/admin/scheduler', label: 'Scheduler', icon: Clock },
      { to: '/admin/email-marketing', label: 'Email Marketing', icon: Mail },
      { to: '/admin/sip2', label: 'SIP2 Self-Checkout', icon: Monitor },
      { to: '/admin/home-delivery-settings', label: 'Home Delivery', icon: Truck },
      { to: '/admin/virus-scan', label: 'Virus Scanning', icon: ShieldCheck },
      { to: '/admin/search-engine', label: 'Search Engine', icon: Search },
      { to: '/admin/storage', label: 'Storage', icon: HardDrive },
      { to: '/admin/about', label: 'About Us', icon: Building2 },
    ],
  },
  {
    id: 'people',
    label: 'People',
    icon: Users,
    items: [
      { to: '/admin/users', label: 'Users', icon: Users },
      { to: '/admin/staff', label: 'Staff Management', icon: Users },
      { to: '/admin/board', label: 'Board Management', icon: Shield },
    ],
  },
  {
    id: 'content',
    label: 'Content & Collections',
    icon: BookOpen,
    items: [
      { to: '/admin/ai', label: 'Ollama AI Controls', icon: Zap },
      { to: '/admin/migration', label: 'Data Migration', icon: Upload },
      { to: '/admin/learning-paths', label: 'Learning Paths', icon: BookOpen },
      { to: '/admin/courses', label: 'Courses', icon: BookOpen },
      { to: '/admin/courses/feedback', label: 'Course Feedback', icon: MessageSquare },
      { to: '/admin/databases', label: 'Databases', icon: Database },
      { to: '/admin/events', label: 'Events', icon: Settings },
      { to: '/admin/acquisition', label: 'Acquisition', icon: ShoppingCart },
      { to: '/staff/feature-flags', label: 'Feature Flags (Staff)', icon: ToggleRight },
    ],
  },
  {
    id: 'reports',
    label: 'Reports & Analytics',
    icon: BarChart3,
    items: [
      { to: '/admin/financial', label: 'Financial Reports', icon: Wallet },
      { to: '/admin/annual-reports', label: 'Annual Reports', icon: FileText },
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/admin/analytics/sharing', label: 'Sharing Analytics', icon: Share2 },
      { to: '/admin/analytics/journeys', label: 'Journey Analytics', icon: Route },
      { to: '/admin/treasurer', label: 'Treasurer Dashboard', icon: DollarSign },
      { to: '/admin/board-treasurer', label: 'Board Treasurer', icon: PieChart },
      { to: '/admin/strategic', label: 'Strategic Planning', icon: ToggleRight },
      { to: '/admin/ban-tracker', label: 'Ban Tracker', icon: ShieldAlert },
    ],
  },
  {
    id: 'system',
    label: 'System',
    icon: Server,
    items: [
      { to: '/admin/system-health', label: 'System Health', icon: Activity },
      { to: '/admin/monitoring', label: 'Monitoring', icon: BarChart3 },
      { to: '/admin/api-status', label: 'API Status', icon: Server },
      { to: '/admin/cache', label: 'Cache Metrics', icon: Database },
    ],
  },
];

interface AdminSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  isMobile?: boolean;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ isOpen = true, onClose, isMobile = false }) => {
  const location = useLocation();
  const { isFeatureEnabled } = useOrganizationFeatures();

  // Feature-flag-aware menu groups: filter out items tied to disabled features
  const filteredMenuGroups = useMemo(() => {
    const featureFlagMap: Record<string, string> = {
      '/admin/ai': 'ai_tools_enabled',
      '/admin/events': 'events_enabled',
      '/admin/email-marketing': 'events_enabled',
      '/admin/learning-paths': 'learning_platform_enabled',
      '/admin/courses': 'learning_platform_enabled',
      '/admin/courses/feedback': 'learning_platform_enabled',
      '/admin/board': 'board_features_enabled',
      '/admin/strategic': 'board_features_enabled',
      '/admin/financial': 'board_features_enabled',
      '/admin/financial-config': 'board_features_enabled',
      '/admin/treasurer': 'board_features_enabled',
      '/admin/board-treasurer': 'board_features_enabled',
      '/admin/annual-reports': 'board_features_enabled',
      '/admin/acquisition': 'acquisition_enabled',
      '/admin/email-notifications': 'email_notifications_enabled',
      '/admin/home-delivery-settings': 'home_delivery_enabled',
      '/admin/migration': 'migration_enabled',
    };

    return adminMenuGroups
      .map(group => ({
        ...group,
        items: group.items.filter(item => {
          const flag = featureFlagMap[item.to];
          return !flag || isFeatureEnabled(flag);
        }),
      }))
      .filter(group => group.items.length > 0);
  }, [isFeatureEnabled]);

  const allPaths = useMemo(() => filteredMenuGroups.flatMap(g => g.items.map(i => i.to)), [filteredMenuGroups]);

  const isActive = (path: string) => {
    if (location.pathname === path) return true;
    if (!location.pathname.startsWith(path + '/')) return false;
    // Don't use prefix matching if a more specific menu item matches
    return !allPaths.some(p => p !== path && p.length > path.length &&
      (location.pathname === p || location.pathname.startsWith(p + '/')));
  };

  // Auto-expand the group that contains the active item
  const activeGroupId = useMemo(() => {
    for (const group of filteredMenuGroups) {
      if (group.items.some(item => isActive(item.to))) {
        return group.id;
      }
    }
    return 'overview';
  }, [location.pathname]);

  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    new Set([activeGroupId])
  );

  // Keep active group expanded when route changes
  React.useEffect(() => {
    setExpandedGroups(prev => {
      if (prev.has(activeGroupId)) return prev;
      const next = new Set(prev);
      next.add(activeGroupId);
      return next;
    });
  }, [activeGroupId]);

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  };

  if (isMobile && !isOpen) {
    return null;
  }

  return (
    <aside
      className={clsx(
        'bg-white dark:bg-earth-800 border-r border-lsc-border dark:border-earth-700',
        isMobile ? 'fixed inset-0 top-16 z-40 w-64 overflow-y-auto' : 'w-64 hidden lg:block'
      )}
    >
      <div className="p-4 space-y-1">
        <div className="text-xs font-semibold text-lsc-dark/70 dark:text-lsc-cream/70 px-3 py-2 uppercase tracking-wider">
          Administration
        </div>
        {filteredMenuGroups.map((group) => {
          const GroupIcon = group.icon;
          const isExpanded = expandedGroups.has(group.id);
          const hasActiveItem = group.items.some(item => isActive(item.to));

          return (
            <div key={group.id} className="mb-1">
              <button
                onClick={() => toggleGroup(group.id)}
                className={clsx(
                  'w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors',
                  hasActiveItem
                    ? 'bg-lsc-orange/10 dark:bg-lsc-orange/15'
                    : 'hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10'
                )}
                aria-expanded={isExpanded}
              >
                <span className="flex items-center gap-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                  <GroupIcon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                  {group.label}
                </span>
                {isExpanded ? (
                  <ChevronDown aria-hidden="true" className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70" />
                ) : (
                  <ChevronRight aria-hidden="true" className="w-4 h-4 text-lsc-dark/50 dark:text-lsc-cream/70" />
                )}
              </button>
              {isExpanded && (
                <div className="ml-2 mt-1 space-y-0.5">
                  {group.items.map(({ to, label, icon: Icon }) => (
                    <Link
                      key={to}
                      to={to}
                      onClick={isMobile ? onClose : undefined}
                      className={clsx(
                        'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                        isActive(to)
                          ? 'bg-lsc-orange/15 text-lsc-orange'
                          : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-orange/5 dark:hover:bg-lsc-orange/10'
                      )}
                    >
                      <Icon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};

export default AdminSidebar;
