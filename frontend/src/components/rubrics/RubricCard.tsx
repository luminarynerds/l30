import React from 'react';
import { Link } from 'react-router-dom';
import { Scale, Star, ExternalLink, ListChecks } from 'lucide-react';
import type { Rubric } from './types';

interface Props {
  rubric: Rubric;
  linkTo?: string;
  showAssessButton?: boolean;
  onAssess?: () => void;
}

/**
 * Card component for displaying a rubric in a list.
 */
export const RubricCard: React.FC<Props> = ({
  rubric,
  linkTo,
  showAssessButton = true,
  onAssess,
}) => {
  const CardWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    if (linkTo) {
      return (
        <Link
          to={linkTo}
          className="block bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700 hover:border-blue-300 dark:hover:border-blue-600 hover:shadow-md transition-all duration-200"
        >
          {children}
        </Link>
      );
    }
    return (
      <div className="bg-white dark:bg-earth-800 rounded-xl border border-earth-200 dark:border-earth-700">
        {children}
      </div>
    );
  };

  return (
    <CardWrapper>
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/40 rounded-lg">
              <Scale className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-earth-900 dark:text-white text-lg line-clamp-2">
                {rubric.title}
              </h3>
              {rubric.category && (
                <span className="text-sm text-earth-500 dark:text-earth-400 capitalize">
                  {rubric.category.replace(/_/g, ' ')}
                </span>
              )}
            </div>
          </div>
          {rubric.is_featured && (
            <div className="flex items-center gap-1 text-amber-500" title="Featured">
              <Star className="h-5 w-5 fill-current" />
            </div>
          )}
        </div>

        {/* Description */}
        {rubric.description && (
          <p className="text-earth-600 dark:text-earth-300 text-sm mb-4 line-clamp-2">
            {rubric.description}
          </p>
        )}

        {/* Tags */}
        {rubric.tags && rubric.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {rubric.tags.slice(0, 4).map((tag, idx) => (
              <span
                key={idx}
                className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-earth-100 text-earth-700 dark:bg-earth-700 dark:text-earth-300"
              >
                {tag}
              </span>
            ))}
            {rubric.tags.length > 4 && (
              <span className="text-xs text-earth-400">+{rubric.tags.length - 4} more</span>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-earth-100 dark:border-earth-700">
          <div className="flex items-center gap-4 text-sm text-earth-500 dark:text-earth-400">
            <span className="flex items-center gap-1">
              <ListChecks className="h-4 w-4" />
              {rubric.criteria_count || rubric.criteria?.length || 0} criteria
            </span>
            <span>
              Score: {rubric.min_score}-{rubric.max_score}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {rubric.source_url && (
              <a
                href={rubric.source_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-earth-400 hover:text-blue-500 dark:hover:text-blue-400"
                title="View source"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
            {showAssessButton && onAssess && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onAssess();
                }}
                className="px-3 py-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
              >
                Start Assessment
              </button>
            )}
          </div>
        </div>
      </div>
    </CardWrapper>
  );
};

export default RubricCard;
