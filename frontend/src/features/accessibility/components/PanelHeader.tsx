import { Eye, X } from "lucide-react";

interface PanelHeaderProps {
  title: string;
  onClose: () => void;
  closeLabel: string;
}

/**
 * Accessibility panel header component
 * Displays title with icon and close button
 * Sticky header for long scrolling panels
 */
export default function PanelHeader({
  title,
  onClose,
  closeLabel
}: PanelHeaderProps) {
  return (
    <div className="p-4 border-b dark:border-dark-border sticky top-0 bg-white dark:bg-dark-bg dark:bg-dark-bg-secondary z-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Eye
            className="w-5 h-5 text-brand-accent dark:text-brand-accent-light"
            aria-hidden="true"
          />
          <h3 className="font-bold text-earth-900 dark:text-dark-text dark:text-earth-100">
            {title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="p-1.5 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-dark-bg-tertiary rounded-lg transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-accent/50"
        >
          <X
            className="w-5 h-5 text-earth-600 dark:text-earth-800 dark:text-earth-200"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
}
