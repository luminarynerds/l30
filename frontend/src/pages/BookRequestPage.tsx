import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { BookOpen, Search, CheckCircle } from 'lucide-react';
import { patronRequestsApi, LibrarySearchResult } from '../api/domains/patron-requests-api';

export default function BookRequestPage() {
  const { ebookId } = useParams<{ ebookId: string }>();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LibrarySearchResult[]>([]);
  const [selected, setSelected] = useState<LibrarySearchResult | null>(null);
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [response, setResponse] = useState<{ message: string; is_connected: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const libs = await patronRequestsApi.searchLibraries(query);
        setResults(libs);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = useCallback(async () => {
    if (!selected || !ebookId) return;
    setLoading(true);
    try {
      const res = await patronRequestsApi.submitRequest({
        ebook_id: parseInt(ebookId),
        library_directory_id: selected.id,
        patron_email: email || undefined,
        source: 'booktok',
      });
      setResponse({ message: res.message, is_connected: res.is_connected });
      setSubmitted(true);
    } catch {
      setResponse({ message: 'Something went wrong. Please try again.', is_connected: false });
    } finally {
      setLoading(false);
    }
  }, [selected, ebookId, email]);

  if (submitted && response) {
    return (
      <div className="min-h-screen bg-cream-50 dark:bg-earth-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-earth-900 rounded-2xl shadow-soft-md p-8 text-center">
          <CheckCircle className="w-16 h-16 mx-auto mb-4 text-sage-600" />
          <h2 className="text-2xl font-serif font-bold text-earth-900 dark:text-earth-50 mb-3">
            {response.is_connected ? 'Available Now!' : 'Request Sent!'}
          </h2>
          <p className="text-earth-600 dark:text-earth-300 leading-relaxed">
            {response.message}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-50 dark:bg-earth-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-earth-900 rounded-2xl shadow-soft-md p-8">
        <div className="text-center mb-8">
          <BookOpen className="w-12 h-12 mx-auto mb-3 text-amber-600" />
          <h1 className="text-2xl font-serif font-bold text-earth-900 dark:text-earth-50 mb-2">
            Request This Book at Your Library
          </h1>
          <p className="text-earth-500 dark:text-earth-400 text-sm">
            Find your library and let them know you want this title.
          </p>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
            Your Library
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-earth-400" />
            <input
              type="text"
              value={selected ? selected.name : query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected(null);
              }}
              placeholder="Search by library name..."
              className="w-full pl-10 pr-4 py-2.5 border border-earth-200 dark:border-earth-700 rounded-lg
                bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-50
                focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
            />
          </div>

          {results.length > 0 && !selected && (
            <ul className="mt-1 border border-earth-200 dark:border-earth-700 rounded-lg
              bg-white dark:bg-earth-800 max-h-48 overflow-y-auto">
              {results.map((lib) => (
                <li key={lib.id}>
                  <button
                    onClick={() => {
                      setSelected(lib);
                      setResults([]);
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-cream-50 dark:hover:bg-earth-700
                      flex items-center justify-between"
                  >
                    <div>
                      <span className="text-earth-900 dark:text-earth-50 font-medium">{lib.name}</span>
                      {lib.city && lib.state && (
                        <span className="text-earth-500 dark:text-earth-400 text-sm ml-2">
                          {lib.city}, {lib.state}
                        </span>
                      )}
                    </div>
                    {lib.is_connected && (
                      <span className="text-xs bg-sage-100 dark:bg-sage-900 text-sage-700 dark:text-sage-300
                        px-2 py-0.5 rounded-full">
                        Available
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {searching && (
            <p className="mt-2 text-sm text-earth-400">Searching...</p>
          )}
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-earth-700 dark:text-earth-300 mb-2">
            Your Email <span className="text-earth-400 font-normal">(optional)</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Get notified when available"
            className="w-full px-4 py-2.5 border border-earth-200 dark:border-earth-700 rounded-lg
              bg-white dark:bg-earth-800 text-earth-900 dark:text-earth-50
              focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={!selected || loading}
          className="w-full py-3 bg-amber-600 hover:bg-amber-700 disabled:bg-earth-300
            dark:disabled:bg-earth-700 text-white font-medium rounded-lg
            motion-safe:transition-colors disabled:cursor-not-allowed"
        >
          {loading ? 'Sending...' : 'Request This Book'}
        </button>

        <p className="mt-4 text-xs text-earth-400 dark:text-earth-500 text-center">
          Don't see your library? It takes 10 seconds to add it.
        </p>
      </div>
    </div>
  );
}
