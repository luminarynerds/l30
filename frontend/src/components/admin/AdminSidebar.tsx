import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Settings, Users, ToggleRight, Zap, BookOpen, Database, BarChart3, Shield, Building2, Wallet, FileText, ShoppingCart, Palette, Target, Mail, Home } from 'lucide-react';
import { clsx } from '../../utils/helpers';

const adminMenuItems = [
  { to: '/admin', label: 'Dashboard', icon: Home },
  { to: '/admin/features', label: 'Feature Flags', icon: ToggleRight },
  { to: '/admin/personalization', label: 'Personalization Config', icon: Palette },
  { to: '/admin/email-notifications', label: 'Email Settings', icon: Mail },
  { to: '/admin/financial-config', label: 'Financial Config', icon: Wallet },
  { to: '/staff/feature-flags', label: 'Feature Flags (Staff)', icon: ToggleRight },
  { to: '/admin/site-settings', label: 'Site Settings', icon: Settings },
  { to: '/admin/system-limits', label: 'System Limits', icon: Target },
  { to: '/admin/about', label: 'About Us', icon: Building2 },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/staff', label: 'Staff Management', icon: Users },
  { to: '/admin/ai', label: 'AI Settings', icon: Zap },
  { to: '/admin/learning-paths', label: 'Learning Paths', icon: BookOpen },
  { to: '/admin/courses', label: 'Courses', icon: BookOpen },
  { to: '/admin/databases', label: 'Databases', icon: Database },
  { to: '/admin/events', label: 'Events', icon: Settings },
  { to: '/admin/board', label: 'Board Management', icon: Shield },
  { to: '/admin/acquisition', label: 'Acquisition', icon: ShoppingCart },
  { to: '/admin/financial', label: 'Financial Reports', icon: Wallet },
  { to: '/admin/annual-reports', label: 'Annual Reports', icon: FileText },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/strategic', label: 'Strategic Planning', icon: ToggleRight },
];

interface AdminSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  isMobile?: boolean;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ isOpen = true, onClose, isMobile = false }) => {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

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
        {adminMenuItems.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            onClick={isMobile ? onClose : undefined}
            className={clsx(
              'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
              isActive(to)
                ? 'bg-lsc-orange/15 text-lsc-orange'
                : 'text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream/50 dark:hover:bg-earth-700'
            )}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">{label}</span>
          </Link>
        ))}
      </div>
    </aside>
  );
};

export default AdminSidebar;
