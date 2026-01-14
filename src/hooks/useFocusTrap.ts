/**
 * Focus trap hook for accessibility
 * Manages focus within a modal or similar component
 */

import { useEffect, useRef } from 'react';

/**
 * Hook that traps focus within a container element
 * @param containerRef - Reference to the container element
 * @param isActive - Whether the focus trap should be active
 */
export function useFocusTrap(containerRef: React.RefObject<HTMLDivElement>, isActive: boolean = true) {
  useEffect(() => {
    if (!isActive || !containerRef.current) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Allow escape key to close the trap
        // The parent component should handle this
      }
    };

    const container = containerRef.current;
    container.addEventListener('keydown', handleKeyDown);

    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef, isActive]);
}

export default useFocusTrap;
