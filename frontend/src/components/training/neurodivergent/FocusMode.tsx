/**
 * Focus Mode Component
 * Hides distractions to help neurodivergent learners focus
 */
import { useEffect } from 'react';
import { Focus as FocusIcon, X } from 'lucide-react';

interface FocusModeProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  children: React.ReactNode;
}

export function FocusMode({ enabled, onToggle, children }: FocusModeProps) {
  useEffect(() => {
    if (enabled) {
      document.body.classList.add('focus-mode-active');
      const distractions = document.querySelectorAll('.sidebar, nav, header, footer');
      distractions.forEach((el) => {
        (el as HTMLElement).style.display = 'none';
      });
    } else {
      document.body.classList.remove('focus-mode-active');
      const distractions = document.querySelectorAll('.sidebar, nav, header, footer');
      distractions.forEach((el) => {
        (el as HTMLElement).style.display = '';
      });
    }

    return () => {
      document.body.classList.remove('focus-mode-active');
    };
  }, [enabled]);

  if (!enabled) {
    return (
      <>
        <button
          onClick={() => onToggle(true)}
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-2xl shadow-lg hover:bg-lsc-orange transition-colors"
          aria-label="Enable focus mode"
        >
          <FocusIcon aria-hidden="true" className="w-4 h-4" />
          <span>Focus Mode</span>
        </button>
        {children}
      </>
    );
  }

  return (
    <div className="focus-mode-container">
      <style>{`
        .focus-mode-active {
          overflow: hidden;
        }
        .focus-mode-container {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: var(--focus-bg, var(--focus-bg));
          z-index: 9999;
          overflow-y: auto;
        }
        .dark .focus-mode-container {
          background: var(--focus-bg-dark, var(--focus-bg-dark));
        }
        .focus-mode-container .focus-exit {
          position: fixed;
          top: 1rem;
          right: 1rem;
          z-index: 10000;
        }
      `}</style>
      <button
        onClick={() => onToggle(false)}
        className="focus-exit flex items-center gap-2 px-4 py-2 bg-lsc-cream dark:bg-lsc-brown hover:bg-lsc-border dark:hover:bg-lsc-brown/90 text-lsc-dark dark:text-lsc-cream rounded-2xl transition-colors"
        aria-label="Exit focus mode"
      >
        <X aria-hidden="true" className="w-4 h-4" />
        <span>Exit Focus</span>
      </button>
      <div className="max-w-3xl mx-auto p-8">{children}</div>
    </div>
  );
}
