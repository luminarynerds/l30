/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import api from '../../api/api';
import { useTranslation } from '@/i18n'

interface TreeNode {
  id: string;
  question: string;
  yes_next: string | { action: string; result: string };
  no_next: string | { action: string; result: string };
}

interface DecisionTree {
  id: number;
  title: string;
  description: string;
  category: string;
  tree_data: {
    root_node: string;
    nodes: Record<string, TreeNode>;
  };
  view_count: number;
  created_at: string;
}

export default function DecisionTreeBrowser() {
  const { t } = useTranslation()
  const [selectedTreeId, setSelectedTreeId] = useState<number | null>(null);
  const [currentNodeId, setCurrentNodeId] = useState<string>('');

  const { data: trees, isLoading } = useQuery({
    queryKey: ['decision-trees'],
    queryFn: async () => {
      const response = await api.get('/staff-knowledge/decision-trees');
      return response.data as DecisionTree[];
    },
  });

  const { data: selectedTree } = useQuery({
    queryKey: ['decision-tree', selectedTreeId],
    queryFn: async () => {
      if (!selectedTreeId) return null;
      const response = await api.get(`/staff-knowledge/decision-trees/${selectedTreeId}`);
      return response.data as DecisionTree;
    },
    enabled: !!selectedTreeId,
  });

  if (selectedTree && currentNodeId) {
    const nodes = selectedTree.tree_data.nodes;
    const currentNode = nodes[currentNodeId];

    if (!currentNode) {
      return (
        <div className="max-w-3xl mx-auto">
          <button
            onClick={() => {
              setSelectedTreeId(null);
              setCurrentNodeId('');
            }}
            className="flex items-center gap-2 text-lsc-rose dark:text-lsc-rose-light hover:text-lsc-rose dark:text-lsc-rose-light mb-6 font-medium"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Trees
          </button>
          <div className="bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg p-8 text-center">
            <p className="text-status-success-800 dark:text-status-success-300 text-lg font-medium">
              Decision process complete!
            </p>
          </div>
        </div>
      );
    }

    const isYesResult = typeof currentNode.yes_next === 'object';
    const isNoResult = typeof currentNode.no_next === 'object';

    return (
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => {
            setSelectedTreeId(null);
            setCurrentNodeId('');
          }}
          className="flex items-center gap-2 text-lsc-rose dark:text-lsc-rose-light hover:text-lsc-rose dark:text-lsc-rose-light mb-6 font-medium"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Trees
        </button>

        <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-8">
          <h2 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-8">
            {selectedTree.title}
          </h2>

          <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-lg p-8 mb-8 text-center">
            <p className="text-xl font-semibold text-lsc-dark dark:text-lsc-cream mb-6">
              {currentNode.question}
            </p>

            <div className="flex gap-4 justify-center">
              <button
                onClick={() =>
                  setCurrentNodeId(
                    typeof currentNode.yes_next === 'string'
                      ? currentNode.yes_next
                      : ''
                  )
                }
                className="px-8 py-3 bg-status-success-600 hover:bg-status-success-700 text-white rounded-lg font-medium transition"
              >
                Yes
              </button>
              <button
                onClick={() =>
                  setCurrentNodeId(
                    typeof currentNode.no_next === 'string'
                      ? currentNode.no_next
                      : ''
                  )
                }
                className="px-8 py-3 bg-status-danger-600 hover:bg-status-danger-700 text-white rounded-lg font-medium transition"
              >
                No
              </button>
            </div>
          </div>

          {isYesResult && typeof currentNode.yes_next === 'object' && (
            <div className="bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg p-6 mb-6">
              <h3 className="font-serif font-semibold text-status-success-900 dark:text-status-success-200 mb-2">Result (Yes path):</h3>
              <p className="text-status-success-800 dark:text-status-success-300">{currentNode.yes_next.result}</p>
            </div>
          )}

          {isNoResult && typeof currentNode.no_next === 'object' && (
            <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-lg p-6">
              <h3 className="font-serif font-semibold text-status-danger-900 dark:text-status-danger-200 mb-2">Result (No path):</h3>
              <p className="text-status-danger-800 dark:text-status-danger-300">{currentNode.no_next.result}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      {isLoading && (
        <div className="text-center py-12">
          <div className="inline-block motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-lsc-rose"></div>
        </div>
      )}

      {!isLoading && (!trees || trees.length === 0) && (
        <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 rounded-lg border border-lsc-border dark:border-earth-700">
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('components.knowledgeBase.decisionTreeBrowser.noDecisionTreesAvailableYet')}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {trees?.map(tree => (
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events
          <div
            key={tree.id}
            onClick={() => {
              setSelectedTreeId(tree.id);
              setCurrentNodeId(tree.tree_data.root_node);
            }}
            className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-6 hover:shadow-lg transition cursor-pointer"
          >
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              {tree.title}
            </h3>
            {tree.description && (
              <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mb-4 line-clamp-2" title={tree.description}>
                {tree.description}
              </p>
            )}
            <div className="flex items-center justify-between text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <span>{tree.category}</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
