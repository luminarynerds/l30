import React, { useState, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Settings, Users, ToggleRight, Zap, BookOpen, Database, BarChart3, Shield, ShieldAlert, Building2, Wallet, FileText, ShoppingCart, Palette, Target, Mail, Home, ChevronDown, ChevronRight, Activity, Server, MessageSquare, Route, DollarSign, Clock, Lock, Monitor, Truck, Search, HardDrive, ShieldCheck, Upload, Plug } from 'lucide-react';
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
      { to: '/staff/admin', label: 'Dashboard', icon: Home },
    ],
  },
  {
    id: 'configuration',
    label: 'Configuration',
    icon: Settings,
    items: [
      { to: '/staff/admin/site-settings', label: 'Site Settings', icon: Settings },
      { to: '/staff/admin/features', label: 'Feature Flags', icon: ToggleRight },
      { to: '/staff/admin/personalization', label: 'Personalization', icon: Palette },
      { to: '/staff/admin/email-notifications', label: 'Email & Communications', icon: Mail },
      { to: '/staff/admin/financial-config', label: 'Financial Config', icon: Wallet },
      { to: '/staff/admin/system-limits', label: 'System Limits', icon: Target },
      { to: '/staff/admin/security', label: 'Security', icon: Lock },
    ],
  },
  {
    id: 'people',
    label: 'People',
    icon: Users,
    items: [
      { to: '/staff/admin/users', label: 'Users', icon: Users },
      { to: '/staff/admin/staff', label: 'Staff Management', icon: Users },
      { to: '/staff/admin/board', label: 'Board Management', icon: Shield },
    ],
  },
  {
    id: 'content',
    label: 'Content & Collections',
    icon: BookOpen,
    items: [
      { to: '/staff/admin/ai', label: 'Ollama AI Controls', icon: Zap },
      { to: '/staff/admin/migration', label: 'Data Migration', icon: Upload },
      { to: '/staff/admin/learning-paths', label: 'Learning Paths', icon: BookOpen },
      { to: '/staff/admin/courses', label: 'Courses', icon: BookOpen },
      { to: '/staff/admin/databases', label: 'Databases', icon: Database },
      { to: '/staff/admin/events', label: 'Events', icon: Settings },
      { to: '/staff/admin/acquisition', label: 'Acquisition', icon: ShoppingCart },
      { to: '/staff/admin/about', label: 'About Us', icon: Building2 },
    ],
  },
  {
    id: 'integrations',
    label: 'Integrations',
    icon: Plug,
    items: [
      { to: '/staff/admin/sip2', label: 'SIP2 Self-Checkout', icon: Monitor },
      { to: '/staff/admin/home-delivery-settings', label: 'Home Delivery', icon: Truck },
      { to: '/staff/admin/search-engine', label: 'Search Engine', icon: Search },
      { to: '/staff/admin/storage', label: 'Storage', icon: HardDrive },
      { to: '/staff/admin/scheduler', label: 'Scheduler', icon: Clock },
    ],
  },
  {
    id: 'reports',
    label: 'Reports & Analytics',
    icon: BarChart3,
    items: [
      { to: '/staff/admin/financial', label: 'Financial Reports', icon: Wallet },
      { to: '/staff/admin/annual-reports', label: 'Annual Reports', icon: FileText },
      { to: '/staff/admin/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/staff/admin/treasurer', label: 'Treasury', icon: DollarSign },
      { to: '/staff/admin/strategic', label: 'Strategic Planning', icon: Route },
      { to: '/staff/admin/ban-tracker', label: 'Ban Tracker', icon: ShieldAlert },
    ],
  },
  {
    id: 'system',
    label: 'System',
    icon: Server,
    items: [
      { to: '/staff/admin/system-health', label: 'System Health', icon: Activity },
      { to: '/staff/admin/monitoring', label: 'Monitoring', icon: BarChart3 },
      { to: '/staff/admin/api-status', label: 'API Status', icon: Server },
      { to: '/staff/admin/cache', label: 'Cache Metrics', icon: Database },
      { to: '/staff/admin/virus-scan', label: 'Virus Scanning', icon: ShieldCheck },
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
      '/staff/admin/ai': 'ai_tools_enabled',
      '/staff/admin/events': 'events_enabled',
      '/staff/admin/learning-paths': 'learning_platform_enabled',
      '/staff/admin/courses': 'learning_platform_enabled',
      '/staff/admin/board': 'board_features_enabled',
      '/staff/admin/strategic': 'board_features_enabled',
      '/staff/admin/financial': 'board_features_enabled',
      '/staff/admin/financial-config': 'board_features_enabled',
      '/staff/admin/treasurer': 'board_features_enabled',
      '/staff/admin/annual-reports': 'board_features_enabled',
      '/staff/admin/acquisition': 'acquisition_enabled',
      '/staff/admin/email-notifications': 'email_notifications_enabled',
      '/staff/admin/home-delivery-settings': 'home_delivery_enabled',
      '/staff/admin/migration': 'migration_enabled',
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
