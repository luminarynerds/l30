import { useState, useEffect } from 'react';
import { Zap, Filter, X } from 'lucide-react';
import api from '../../services/api';
import ExternalResourceCard from './ExternalResourceCard';

interface ExternalResource {
  id: number;
  title: string;
  description: string;
  source_url: string;
  thumbnail_url?: string;
  provider: string;
  resource_type: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  topics: string[];
  estimated_minutes?: number;
  source_organization?: string;
  is_featured?: boolean;
}

interface ExternalResourcesSectionProps {
  showFilters?: boolean;
  featuredOnly?: boolean;
  maxResources?: number;
  showTitle?: boolean;
}

const DIFFICULTY_OPTIONS = ['all', 'beginner', 'intermediate', 'advanced'] as const;
const TOPIC_OPTIONS = [
  'AI',
  'Ethics',
  'Data Management',
  'Governance',
  'Leadership',
  'Data Visualization',
  'Privacy',
  'Application',
  'Partnerships',
  'Talent',
  'Quality',
];

export default function ExternalResourcesSection({
  showFilters = true,
  featuredOnly = false,
  maxResources = 20,
  showTitle = true,
}: ExternalResourcesSectionProps) {
  const [resources, setResources] = useState<ExternalResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilterPanel, setShowFilterPanel] = useState(false);

  // Filters
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [topicFilter, setTopicFilter] = useState<string | null>(null);

  // Load resources
  useEffect(() => {
    const loadResources = async () => {
      try {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams();
        if (difficultyFilter && difficultyFilter !== 'all') {
          params.append('difficulty', difficultyFilter);
        }
        if (topicFilter) {
          params.append('topic', topicFilter);
        }
        if (featuredOnly) {
          params.append('featured_only', 'true');
        }
        params.append('limit', maxResources.toString());

        const response = await api.get(`/api/v1/learning/external-resources?${params}`);
        setResources(response.data || []);
      } catch (_err) {
        console.error('Failed to load external resources:', _err);
        setError('Unable to load external resources. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    loadResources();
  }, [difficultyFilter, topicFilter, featuredOnly, maxResources]);

  const handleResourceClick = async (resourceId: number) => {
    try {
      await api.post(`/api/v1/learning/external-resources/${resourceId}/click`);
    } catch (_err) {
      console.error('Failed to track resource click:', _err);
    }
  };

  const handleClearFilters = () => {
    setDifficultyFilter('all');
    setTopicFilter(null);
    setShowFilterPanel(false);
  };

  if (loading) {
    return (
      <div className="w-full">
        {showTitle && (
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Curated External Resources
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Learn from industry-leading providers like data.org
            </p>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="bg-gray-200 dark:bg-gray-700 rounded-lg h-96 motion-safe:animate-pulse motion-reduce:animate-none"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <p className="text-red-700 dark:text-red-300">{error}</p>
      </div>
    );
  }

  if (resources.length === 0) {
    return (
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 text-center">
        <Zap className="w-12 h-12 text-blue-600 dark:text-blue-400 mx-auto mb-3" />
        <p className="text-blue-700 dark:text-blue-300">
          No resources found matching your filters.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Header */}
      {showTitle && (
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Curated External Resources
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Learn from industry-leading providers like data.org
          </p>
        </div>
      )}

      {/* Filter Controls */}
      {showFilters && (
        <div className="mb-6">
          <button
            onClick={() => setShowFilterPanel(!showFilterPanel)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 rounded-lg text-gray-700 dark:text-gray-300 font-medium transition-colors"
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>

          {/* Filter Panel */}
          {showFilterPanel && (
            <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-gray-900 dark:text-white">Filter Resources</h3>
                <button
                  onClick={() => setShowFilterPanel(false)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Difficulty Filter */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Difficulty Level
                </label>
                <div className="space-y-2">
                  {DIFFICULTY_OPTIONS.map((opt) => (
                    <label key={opt} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="difficulty"
                        value={opt}
                        checked={difficultyFilter === opt}
                        onChange={(e) => setDifficultyFilter(e.target.value)}
                        className="w-4 h-4"
                      />
                      <span className="text-gray-700 dark:text-gray-300">
                        {opt === 'all' ? 'All Levels' : opt.charAt(0).toUpperCase() + opt.slice(1)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Topic Filter */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Topics
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setTopicFilter(null)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      topicFilter === null
                        ? 'bg-blue-600 text-white dark:bg-blue-500'
                        : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                    }`}
                  >
                    All Topics
                  </button>
                  {TOPIC_OPTIONS.map((topic) => (
                    <button
                      key={topic}
                      onClick={() => setTopicFilter(topicFilter === topic ? null : topic)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        topicFilter === topic
                          ? 'bg-blue-600 text-white dark:bg-blue-500'
                          : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                      }`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>

              {/* Clear Filters Button */}
              <button
                onClick={handleClearFilters}
                className="w-full px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg font-medium transition-colors"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Resource Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {resources.map((resource) => (
          <ExternalResourceCard
            key={resource.id}
            {...resource}
            onResourceClick={handleResourceClick}
          />
        ))}
      </div>

      {/* Results Count */}
      <div className="mt-6 text-sm text-gray-600 dark:text-gray-400">
        Showing {resources.length} resource{resources.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
}
