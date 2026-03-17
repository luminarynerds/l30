import React, { useState } from 'react';
import { AdminSidebar } from './AdminSidebar';
import { Menu, X } from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children, title }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-full overflow-hidden">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:flex-col">
        <AdminSidebar />
      </div>

      {/* Mobile sidebar */}
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isMobile={true}
      />

      {/* Main content */}
      <div className="flex-1 overflow-auto">
        {/* Mobile header with toggle */}
        <div className="lg:hidden sticky top-0 z-20 bg-white dark:bg-earth-800 border-b border-brand-border dark:border-earth-700 px-4 py-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-brand-dark dark:text-brand-cream">
            {title || 'Administration'}
          </h2>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-brand-cream/50 dark:hover:bg-earth-700 rounded-lg focus-visible:ring-2 focus-visible:ring-brand-accent"
          >
            {sidebarOpen ? (
              <X className="w-5 h-5 text-brand-dark dark:text-brand-cream" />
            ) : (
              <Menu className="w-5 h-5 text-brand-dark dark:text-brand-cream" />
            )}
          </button>
        </div>

        {/* Page content */}
        <div className="w-full">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
