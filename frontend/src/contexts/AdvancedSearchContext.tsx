/**
 * Advanced Search Context
 *
 * Provides global state management for the advanced staff search modal.
 * Allows opening the search modal from anywhere in the app with Ctrl+K.
 */

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { AdvancedStaffSearchModal } from '../components/AdvancedStaffSearchModal';

interface AdvancedSearchContextType {
  isOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  toggleSearch: () => void;
}

const AdvancedSearchContext = createContext<AdvancedSearchContextType | undefined>(undefined);

export function AdvancedSearchProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openSearch = useCallback(() => setIsOpen(true), []);
  const closeSearch = useCallback(() => setIsOpen(false), []);
  const toggleSearch = useCallback(() => setIsOpen(prev => !prev), []);

  // Handle Ctrl+K / Cmd+K to open search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for Ctrl+K or Cmd+K
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        openSearch();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openSearch]);

  return (
    <AdvancedSearchContext.Provider value={{ isOpen, openSearch, closeSearch, toggleSearch }}>
      {children}
      <AdvancedStaffSearchModal isOpen={isOpen} onClose={closeSearch} />
    </AdvancedSearchContext.Provider>
  );
}

export function useAdvancedSearch() {
  const context = useContext(AdvancedSearchContext);
  if (!context) {
    throw new Error('useAdvancedSearch must be used within AdvancedSearchProvider');
  }
  return context;
}
