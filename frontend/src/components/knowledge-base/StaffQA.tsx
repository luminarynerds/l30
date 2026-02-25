import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ThumbsUp, MessageSquare, X } from 'lucide-react';
import api from '../../api/api';

interface Question {
  id: number;
  question: string;
  category: string;
  tags: string;
  asked_by_id: number;
  is_answered: boolean;
  is_closed: boolean;
  answer: string | null;
  answer_upvotes: number;
  created_at: string;
  answered_at: string | null;
}

export default function StaffQA() {
  const [showNewQuestion, setShowNewQuestion] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newCategory, setNewCategory] = useState('General');
  const [filterAnswered, setFilterAnswered] = useState(false);
  const queryClient = useQueryClient();

  const { data: questions, isLoading } = useQuery({
    queryKey: ['staff-qa', filterAnswered],
    queryFn: async () => {
      const response = await api.get('/staff-knowledge/qa', {
        params: { answered_only: filterAnswered },
      });
      return response.data as Question[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/staff-knowledge/qa', {
        question: newQuestion,
        category: newCategory,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-qa'] });
      setNewQuestion('');
      setNewCategory('General');
      setShowNewQuestion(false);
    },
  });

  const upvoteMutation = useMutation({
    mutationFn: async (qaId: number) => {
      await api.post(`/staff-knowledge/qa/${qaId}/upvote`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-qa'] });
    },
  });

  const categories = [
    'General',
    'Circulation',
    'Patron Services',
    'Cataloging',
    'Technology',
    'Staff Management',
    'Policies & Procedures',
  ];

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block motion-safe:animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      {/* New Question Button */}
      <div className="mb-6 flex gap-4 items-center">
        <button
          onClick={() => setShowNewQuestion(!showNewQuestion)}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition"
        >
          Ask a Question
        </button>

        <div className="flex-1 flex gap-2">
          <button
            onClick={() => setFilterAnswered(false)}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              !filterAnswered
                ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                : 'bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200 border border-earth-200 dark:border-earth-700'
            }`}
          >
            All Questions
          </button>
          <button
            onClick={() => setFilterAnswered(true)}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              filterAnswered
                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800'
                : 'bg-earth-100 dark:bg-earth-700 text-earth-700 dark:text-earth-200 border border-earth-200 dark:border-earth-700'
            }`}
          >
            Answered
          </button>
        </div>
      </div>

      {/* New Question Form */}
      {showNewQuestion && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-earth-900 dark:text-earth-50">Ask a Question</h3>
            <button
              onClick={() => setShowNewQuestion(false)}
              className="text-earth-500 dark:text-earth-400 hover:text-earth-600 dark:hover:text-earth-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">
                Category
              </label>
              <select
                value={newCategory}
                onChange={e => setNewCategory(e.target.value)}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-50"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-earth-700 dark:text-earth-200 mb-1">
                Question
              </label>
              <textarea
                value={newQuestion}
                onChange={e => setNewQuestion(e.target.value)}
                placeholder="Ask your question here..."
                rows={4}
                className="w-full px-3 py-2 border border-earth-300 dark:border-earth-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-50"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => createMutation.mutate()}
                disabled={!newQuestion.trim() || createMutation.isPending}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-earth-400 text-white rounded-lg font-medium transition"
              >
                Post Question
              </button>
              <button
                onClick={() => setShowNewQuestion(false)}
                className="px-4 py-2 bg-earth-200 dark:bg-earth-600 hover:bg-earth-300 dark:hover:bg-earth-500 text-earth-700 dark:text-earth-200 rounded-lg font-medium transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-4">
        {!questions || questions.length === 0 ? (
          <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 rounded-lg border border-earth-200 dark:border-earth-700">
            <MessageSquare className="w-12 h-12 text-earth-500 dark:text-earth-400 mx-auto mb-3" />
            <p className="text-earth-600 dark:text-earth-400">
              {filterAnswered ? 'No answered questions yet.' : 'No questions yet. Be the first to ask!'}
            </p>
          </div>
        ) : (
          questions.map(q => (
            <div
              key={q.id}
              className={`border rounded-lg p-6 ${
                q.is_answered
                  ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                  : 'bg-white dark:bg-earth-800 border-earth-200 dark:border-earth-700'
              }`}
            >
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-lg font-semibold text-earth-900 dark:text-earth-50">
                    {q.question}
                  </h4>
                  {q.is_answered && (
                    <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs font-medium rounded-full">
                      Answered
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-sm text-earth-600 dark:text-earth-400">
                  <span className="bg-earth-100 dark:bg-earth-700 px-2 py-1 rounded">
                    {q.category}
                  </span>
                  <span>
                    {new Date(q.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {q.is_answered && q.answer && (
                <div className="bg-white dark:bg-earth-800 border border-green-200 dark:border-green-800 rounded-lg p-4 mb-4">
                  <h5 className="font-semibold text-earth-900 dark:text-earth-50 mb-2">Answer:</h5>
                  <p className="text-earth-700 dark:text-earth-200 mb-3">{q.answer}</p>
                  <button
                    onClick={() => upvoteMutation.mutate(q.id)}
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-700 dark:text-blue-300 font-medium text-sm"
                  >
                    <ThumbsUp className="w-4 h-4" />
                    Helpful ({q.answer_upvotes})
                  </button>
                </div>
              )}

              {!q.is_answered && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 text-center text-blue-800 dark:text-blue-300">
                  <p className="text-sm font-medium">Awaiting answer from a colleague...</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
