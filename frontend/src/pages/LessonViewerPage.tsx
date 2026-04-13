/* eslint-disable no-case-declarations */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { API_BASE } from '@/api/types';
import {
  ArrowLeft, CheckCircle, Clock, AlertTriangle,
  FileText, Puzzle, Volume2, Eye, Type,
  ChevronLeft, ChevronRight, Bookmark, BookmarkCheck,
  ThumbsUp, ThumbsDown, Flag, MessageSquare, Keyboard
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/PreferencesContext';
import api from '../api/api';
import toast from 'react-hot-toast';
import { addToRecentlyViewed, setLastLesson } from '../services/learning-storage';
import { useTranslation} from '@/i18n'

// Security: Strict DOMPurify config to limit XSS attack surface
const DOMPURIFY_CONFIG = {
  ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'code', 'pre', 'div', 'span', 'section'],
  ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'id'],
  KEEP_CONTENT: true
};

interface QuizQuestion {
  id: number;
  question_text: string;
  question_type: string;
  options: { text: string; is_correct: boolean }[];
  explanation: string | null;
}

interface LessonVariant {
  id: number;
  variant_type: string;
  content: unknown;
}

interface Lesson {
  id: number;
  module_id: number;
  title: string;
  lesson_type: 'article' | 'video' | 'quiz' | 'sandbox';
  content: unknown;
  estimated_minutes: number | null;
  sensory_notes: string | null;
  variants: LessonVariant[];
  quiz_questions: QuizQuestion[];
}

interface CourseLesson {
  id: number;
  title: string;
  module_id: number;
}

interface CourseModule {
  id: number;
  title: string;
  lessons: CourseLesson[];
}

interface CourseStructure {
  id: number;
  title: string;
  modules: CourseModule[];
}

interface QuizResultFeedback {
  question_id: number;
  correct: boolean;
}

interface QuizResult {
  passed: boolean;
  score: number;
  total_questions: number;
  percentage: number;
  feedback: QuizResultFeedback[];
}

interface ArticleContent {
  body?: string;
  text?: string;
}

interface VideoContent {
  video_url?: string;
  transcript?: string;
}

// Lesson bookmark helpers
// Uses localStorage as offline cache; will sync to backend when
// POST/DELETE ${API_BASE}/learning/lessons/{id}/bookmark and
// GET ${API_BASE}/learning/my-bookmarks endpoints are available.
const BOOKMARKS_KEY = 'lsc_lesson_bookmarks';

const getBookmarksFromStorage = (): number[] => {
  try {
    const stored = localStorage.getItem(BOOKMARKS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (err) {
    Sentry.captureException(err);
    return [];
  }
};

const getBookmarks = async (): Promise<number[]> => {
  try {
    return await api.get<number[]>(`${API_BASE}/learning/my-bookmarks`);
  } catch (err) {
    Sentry.captureException(err);
  }
  return getBookmarksFromStorage();
};

const toggleBookmark = async (lessonId: number): Promise<boolean> => {
  const bookmarks = getBookmarksFromStorage();
  const index = bookmarks.indexOf(lessonId);
  if (index > -1) {
    bookmarks.splice(index, 1);
  } else {
    bookmarks.push(lessonId);
  }
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  try {
    if (index === -1) {
      await api.post(`${API_BASE}/learning/lessons/${lessonId}/bookmark`);
    } else {
      await api.delete(`${API_BASE}/learning/lessons/${lessonId}/bookmark`);
    }
  } catch (err) {
    Sentry.captureException(err);
  }
  return index === -1; // returns true if added, false if removed
};

const VARIANT_ICONS: Record<string, React.ElementType> = {
  audio: Volume2,
  visual: Eye,
  text_only: Type,
  default: FileText,
};

// Interactive Sandbox Player Component
interface SandboxContent {
  sandbox_type?: 'code' | 'prompt' | 'drag_drop' | 'fill_blank' | 'matching';
  instructions?: string;
  initial_code?: string;
  expected_output?: string;
  hints?: string[];
  prompt_template?: string;
  items?: { id: string; text: string; correct_zone?: string }[];
  zones?: { id: string; label: string }[];
  blanks?: { id: string; answer: string; options?: string[] }[];
  pairs?: { left: string; right: string }[];
}

function SandboxPlayer({ content, onComplete }: { content: SandboxContent | null; onComplete: () => void }) {
  const { t } = useTranslation();
  const [userInput, setUserInput] = useState('');
  const [output, setOutput] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(0);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [matchingSelections, setMatchingSelections] = useState<Record<string, string>>({});
  const [fillBlankAnswers, setFillBlankAnswers] = useState<Record<string, string>>({});

  if (!content) {
    return (
      <div className="p-6 md:p-8">
        <div className="bg-lsc-cream dark:bg-lsc-dark rounded-xl p-6 text-center">
          <Puzzle aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-dark/70 dark:text-lsc-cream/80 mb-4" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            No sandbox content available.
          </p>
        </div>
      </div>
    );
  }

  const sandboxType = content.sandbox_type || 'code';

  const checkAnswer = () => {
    let correct = false;

    switch (sandboxType) {
      case 'code':
        // Simple output matching - in production, this would run in a secure sandbox
        correct = userInput.trim().toLowerCase().includes(content.expected_output?.toLowerCase() || '');
        break;
      case 'prompt':
        // Check if prompt includes key elements
        const promptLower = userInput.toLowerCase();
        correct = content.expected_output?.split(',').every(keyword =>
          promptLower.includes(keyword.trim().toLowerCase())
        ) || false;
        break;
      case 'fill_blank':
        correct = content.blanks?.every(blank =>
          fillBlankAnswers[blank.id]?.toLowerCase() === blank.answer.toLowerCase()
        ) || false;
        break;
      case 'matching':
        correct = content.pairs?.every(pair =>
          matchingSelections[pair.left] === pair.right
        ) || false;
        break;
    }

    setIsCorrect(correct);
    if (correct) {
      onComplete();
    }
  };

  const resetSandbox = () => {
    setUserInput(content.initial_code || '');
    setOutput(null);
    setIsCorrect(null);
    setShowHint(0);
    setMatchingSelections({});
    setFillBlankAnswers({});
  };

  return (
    <div className="p-6 md:p-8">
      {/* Instructions */}
      {content.instructions && (
        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
          <h4 className="font-medium text-blue-800 dark:text-blue-300 mb-2 flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            Instructions
          </h4>
          <p className="text-blue-700 dark:text-blue-200 text-sm whitespace-pre-wrap">{content.instructions}</p>
        </div>
      )}

      {/* Code Sandbox */}
      {sandboxType === 'code' && (
        <div className="space-y-4">
          <div className="bg-earth-900 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 bg-earth-800 border-b border-earth-700">
              <span className="text-sm text-earth-600 dark:text-earth-300">Code Editor</span>
            </div>
            <textarea
              value={userInput || content.initial_code || ''}
              onChange={e => setUserInput(e.target.value)}
              className="w-full h-48 p-4 bg-transparent text-green-400 font-mono text-sm resize-none focus:outline-none"
              placeholder={t('lessonViewer.writeYourCodeHere')}
              spellCheck={false}
            />
          </div>

          {output !== null && (
            <div className="bg-earth-800 rounded-xl p-4">
              <span className="text-xs text-earth-600 dark:text-earth-300 block mb-2">Output:</span>
              <pre className="text-sm text-lsc-cream font-mono">{output}</pre>
            </div>
          )}
        </div>
      )}

      {/* Prompt Sandbox */}
      {sandboxType === 'prompt' && (
        <div className="space-y-4">
          {content.prompt_template && (
            <div className="p-4 bg-lsc-cream dark:bg-lsc-brown rounded-xl">
              <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 block mb-2">Template:</span>
              <p className="text-sm text-lsc-dark dark:text-lsc-cream font-mono">{content.prompt_template}</p>
            </div>
          )}
          <textarea
            value={userInput}
            onChange={e => setUserInput(e.target.value)}
            className="w-full h-32 p-4 rounded-xl border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream resize-none"
            placeholder={t('lessonViewer.writeYourPromptHere')}
          />
        </div>
      )}

      {/* Fill in the Blanks */}
      {sandboxType === 'fill_blank' && content.blanks && (
        <div className="space-y-4">
          {content.blanks.map((blank, idx) => (
            <div key={blank.id} className="flex items-center gap-3">
              <span className="text-lsc-dark dark:text-lsc-cream">{idx + 1}.</span>
              {blank.options ? (
                <select
                  value={fillBlankAnswers[blank.id] || ''}
                  onChange={e => setFillBlankAnswers(prev => ({ ...prev, [blank.id]: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                >
                  <option value="">Select an answer...</option>
                  {blank.options.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={fillBlankAnswers[blank.id] || ''}
                  onChange={e => setFillBlankAnswers(prev => ({ ...prev, [blank.id]: e.target.value }))}
                  className="flex-1 px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
                  placeholder={t('placeholder.lessonViewer.typeYourAnswer')}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Matching */}
      {sandboxType === 'matching' && content.pairs && content.pairs.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Match these:</span>
            {content.pairs.map(pair => (
              <div key={pair.left} className="p-3 bg-lsc-cream dark:bg-lsc-brown rounded-lg">
                <span className="text-lsc-dark dark:text-lsc-cream">{pair.left}</span>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">With:</span>
            {content.pairs && content.pairs.map(pair => (
              <select
                key={pair.left}
                value={matchingSelections[pair.left] || ''}
                onChange={e => setMatchingSelections(prev => ({ ...prev, [pair.left]: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream"
              >
                <option value="">Select match...</option>
                {content.pairs!.map(p => (
                  <option key={p.right} value={p.right}>{p.right}</option>
                ))}
              </select>
            ))}
          </div>
        </div>
      )}

      {/* Hints */}
      {content.hints && content.hints.length > 0 && (
        <div className="mt-4">
          {showHint > 0 && (
            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800 mb-3">
              <span className="text-xs text-yellow-600 dark:text-yellow-400 block mb-1">Hint {showHint}:</span>
              <p className="text-sm text-yellow-700 dark:text-yellow-300">{content.hints[showHint - 1]}</p>
            </div>
          )}
          {showHint < content.hints.length && (
            <button
              onClick={() => setShowHint(prev => prev + 1)}
              className="text-sm text-lsc-orange hover:underline"
            >
              {showHint === 0 ? 'Need a hint?' : 'Show another hint'}
            </button>
          )}
        </div>
      )}

      {/* Result Feedback */}
      {isCorrect !== null && (
        <div className={`mt-4 p-4 rounded-xl ${
          isCorrect
            ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
            : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
        }`}>
          <p className={`font-medium ${isCorrect ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
            {isCorrect ? 'Correct! Well done!' : 'Not quite right. Try again!'}
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-6 flex gap-3">
        <button
          onClick={checkAnswer}
          className="flex-1 py-3 bg-lsc-orange text-white rounded-xl font-medium hover:brightness-90 transition-colors"
        >
          Check Answer
        </button>
        <button
          onClick={resetSandbox}
          className="px-4 py-3 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-xl font-medium hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/80 transition-colors"
        >
          Reset
        </button>
      </div>
    </div>
  );
}

export default function LessonViewerPage() {
  const { t } = useTranslation()
  const { id: courseId, lessonId } = useParams<{ id: string; lessonId: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { preferences } = usePreferences();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [courseStructure, setCourseStructure] = useState<CourseStructure | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [activeVariant, setActiveVariant] = useState<string>('default');
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [showKeyboardHelp, setShowKeyboardHelp] = useState(false);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);

  // Calculate navigation
  const allLessons = courseStructure?.modules.flatMap(m => m.lessons) || [];
  const currentIndex = allLessons.findIndex(l => l.id === Number(lessonId));
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;

  // Navigate to lesson
  const goToLesson = useCallback((lesson: CourseLesson | null) => {
    if (lesson && courseId) {
      navigate(`/learn/course/${courseId}/lesson/${lesson.id}`);
    }
  }, [courseId, navigate]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.key) {
        case 'ArrowLeft':
        case 'j':
          if (prevLesson) {
            e.preventDefault();
            goToLesson(prevLesson);
          }
          break;
        case 'ArrowRight':
        case 'k':
          if (nextLesson) {
            e.preventDefault();
            goToLesson(nextLesson);
          }
          break;
        case 'b':
          e.preventDefault();
          handleToggleBookmark();
          break;
        case 'm':
          if (!completed) {
            e.preventDefault();
            handleComplete();
          }
          break;
        case '?':
          e.preventDefault();
          setShowKeyboardHelp(prev => !prev);
          break;
        case 'Escape':
          setShowKeyboardHelp(false);
          setShowFeedback(false);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prevLesson, nextLesson, goToLesson, completed]);

  useEffect(() => {
    if (lessonId && isAuthenticated) {
      fetchLesson();
      getBookmarks().then(bm => setIsBookmarked(bm.includes(Number(lessonId))));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, isAuthenticated]);

  useEffect(() => {
    if (courseId && isAuthenticated) {
      api.get(`${API_BASE}/learning/courses/${courseId}`).then(data => {
        setCourseStructure(data);
        // Add to recently viewed
        addToRecentlyViewed({ id: data.id, title: data.title });
      }).catch((err) => {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
        setError('Unable to load course structure');
      });
    }
  }, [courseId, isAuthenticated]);

  // Track last lesson for quick resume feature
  useEffect(() => {
    if (lesson && courseStructure) {
      setLastLesson({
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        courseId: courseStructure.id,
        courseTitle: courseStructure.title,
        viewedAt: new Date().toISOString(),
      });
    }
  }, [lesson, courseStructure]);

  const fetchLesson = async () => {
    try {
      const data = await api.get(`${API_BASE}/learning/lessons/${lessonId}`);
      setLesson(data);
      // Set preferred variant if available
      if (preferences?.preferred_content_variant &&
          data.variants.some((v: LessonVariant) => v.variant_type === preferences.preferred_content_variant)) {
        setActiveVariant(preferences.preferred_content_variant);
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Unable to load lesson';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    try {
      await api.post(`${API_BASE}/learning/lessons/${lessonId}/complete`);
      setCompleted(true);
      toast.success(t('lessonViewer.lessonMarkedAsComplete'));
    } catch (err) {
      Sentry.captureException(err);
    }
  };

  const handleToggleBookmark = async () => {
    if (!lessonId) return;
    const added = await toggleBookmark(Number(lessonId));
    setIsBookmarked(added);
    toast.success(added ? 'Lesson bookmarked!' : 'Bookmark removed');
  };

  const handleFeedback = async (type: 'helpful' | 'not_helpful' | 'content_error' | 'broken_link' | 'accessibility' | 'other') => {
    if (!courseId) return;
    try {
      await api.post(`${API_BASE}/learning/feedback`, {
        course_id: Number(courseId),
        lesson_id: lessonId ? Number(lessonId) : undefined,
        feedback_type: type,
      });
      setFeedbackSubmitted(true);
      setShowFeedback(false);
      const isReport = !['helpful', 'not_helpful'].includes(type);
      toast.success(isReport ? t('toast.lessonViewer.issueReportedThankYou') : t('toast.lessonViewer.thanksForYourFeedback'));
    } catch (err) {
      Sentry.captureException(err);
      toast.error(t('lessonViewer.unableToSubmitFeedbackPlease'));
    }
  };

  const handleQuizAnswer = (questionId: number, optionIndex: number) => {
    if (quizSubmitted) return;
    setQuizAnswers(prev => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleQuizSubmit = async () => {
    if (!lesson) return;

    const answers = Object.entries(quizAnswers).map(([qId, optIdx]) => ({
      question_id: Number(qId),
      selected_option_index: optIdx,
    }));

    try {
      const result = await api.post<QuizResult>(`${API_BASE}/learning/lessons/${lessonId}/quiz/submit`, { answers });
      setQuizResult(result);
      setQuizSubmitted(true);
      if (result.passed) {
        setCompleted(true);
      }
    } catch (err) {
      Sentry.captureException(err);
      toast.error(t('lessonViewer.unableToSubmitQuizPlease'));
    }
  };

  const getActiveContent = (): ArticleContent | VideoContent | SandboxContent | null => {
    if (!lesson) return null;
    if (activeVariant === 'default') {
      return lesson.content as ArticleContent | VideoContent | SandboxContent | null;
    }
    const variant = lesson.variants.find(v => v.variant_type === activeVariant);
    return (variant?.content || lesson.content) as ArticleContent | VideoContent | SandboxContent | null;
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">{t('lessonViewer.pleaseSignInToView')}</p>
          <Link to="/account" className="text-lsc-orange dark:text-lsc-orange-light hover:underline">Sign In</Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
        <div className="max-w-4xl mx-auto motion-safe:animate-pulse">
          <div className="h-8 bg-lsc-cream dark:bg-lsc-brown rounded w-48 mb-6"></div>
          <div className="h-96 bg-lsc-cream dark:bg-lsc-brown rounded-xl"></div>
        </div>
      </div>
    );
  }

  if (error || !lesson) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl">
            {error || 'Lesson not found'}
          </div>
        </div>
      </div>
    );
  }

  const content = getActiveContent();

  return (
    <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark">
      {/* Header */}
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link
            to={`/learn/course/${courseId}`}
            className="inline-flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-orange dark:hover:text-lsc-orange"
          >
            <ChevronLeft aria-hidden="true" className="w-5 h-5" />
            Back to Course
          </Link>

          <div className="flex items-center gap-2">
            {/* Keyboard shortcuts help */}
            <button
              onClick={() => setShowKeyboardHelp(true)}
              className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream rounded-lg"
              aria-label={t('aria.lessonViewer.keyboardShortcuts')}
              title="Keyboard shortcuts (?)"
            >
              <Keyboard aria-hidden="true" className="w-5 h-5" />
            </button>

            {/* Bookmark button */}
            <button
              onClick={handleToggleBookmark}
              className={`p-2 rounded-lg transition-colors ${
                isBookmarked
                  ? 'text-lsc-orange'
                  : 'text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
              }`}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark lesson'}
              title={`Bookmark (B)`}
            >
              {isBookmarked ? (
                <BookmarkCheck aria-hidden="true" className="w-5 h-5" />
              ) : (
                <Bookmark aria-hidden="true" className="w-5 h-5" />
              )}
            </button>

            {completed ? (
              <span className="inline-flex items-center gap-2 text-green-600 dark:text-green-400 text-sm px-3 py-2">
                <CheckCircle aria-hidden="true" className="w-5 h-5" />
                Completed
              </span>
            ) : (
              <button
                onClick={handleComplete}
                className="inline-flex items-center gap-2 bg-lsc-orange hover:brightness-90 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
                title="Mark complete (M)"
              >
                <CheckCircle aria-hidden="true" className="w-4 h-4" />
                Mark Complete
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Keyboard Shortcuts Modal */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
      {showKeyboardHelp && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowKeyboardHelp(false)} onKeyDown={(e) => { if (e.key === 'Escape') setShowKeyboardHelp(false) }} role="presentation">
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-md w-full p-6" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="keyboard-shortcuts-title">
            <h3 id="keyboard-shortcuts-title" className="text-lg font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
              <Keyboard className="w-5 h-5" />
              Keyboard Shortcuts
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-lsc-border dark:border-earth-700">
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Previous lesson</span>
                <div className="flex gap-1">
                  <kbd className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown rounded text-xs font-mono">←</kbd>
                  <span className="text-lsc-dark/60 dark:text-lsc-cream/70">or</span>
                  <kbd className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown rounded text-xs font-mono">J</kbd>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-lsc-border dark:border-earth-700">
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Next lesson</span>
                <div className="flex gap-1">
                  <kbd className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown rounded text-xs font-mono">→</kbd>
                  <span className="text-lsc-dark/60 dark:text-lsc-cream/70">or</span>
                  <kbd className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown rounded text-xs font-mono">K</kbd>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-lsc-border dark:border-earth-700">
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Toggle bookmark</span>
                <kbd className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown rounded text-xs font-mono">B</kbd>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-lsc-border dark:border-earth-700">
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Mark complete</span>
                <kbd className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown rounded text-xs font-mono">M</kbd>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-lsc-dark/70 dark:text-lsc-cream/70">Show/hide shortcuts</span>
                <kbd className="px-2 py-1 bg-lsc-cream dark:bg-lsc-brown rounded text-xs font-mono">?</kbd>
              </div>
            </div>
            <button
              onClick={() => setShowKeyboardHelp(false)}
              className="mt-6 w-full py-2 bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-xl font-medium hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/80"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Lesson Title */}
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            {lesson.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/80">
            {lesson.estimated_minutes && (
              <span className="flex items-center gap-1">
                <Clock aria-hidden="true" className="w-4 h-4" />
                ~{lesson.estimated_minutes} min
              </span>
            )}
          </div>
        </div>

        {/* Sensory warning */}
        {lesson.sensory_notes && (
          <div className="flex items-start gap-3 bg-lsc-cream dark:bg-lsc-dark/20 border border-earth-200 dark:border-earth-800 text-lsc-orange dark:text-lsc-orange-light px-4 py-3 rounded-xl mb-6">
            <AlertTriangle aria-hidden="true" className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <div>
              <strong className="font-medium">Sensory Note:</strong> {lesson.sensory_notes}
            </div>
          </div>
        )}

        {/* Content variant selector */}
        {lesson.variants.length > 0 && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 mb-6 shadow-sm">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/80 mb-3">
              Choose your preferred format:
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setActiveVariant('default')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                  activeVariant === 'default'
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-earth-300 hover:bg-lsc-cream dark:hover:bg-lsc-brown/90'
                }`}
              >
                <FileText aria-hidden="true" className="w-4 h-4" />
                Default
              </button>
              {lesson.variants.map(variant => {
                const Icon = VARIANT_ICONS[variant.variant_type] || FileText;
                return (
                  <button
                    key={variant.id}
                    onClick={() => setActiveVariant(variant.variant_type)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                      activeVariant === variant.variant_type
                        ? 'bg-lsc-orange text-white'
                        : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-earth-300 hover:bg-lsc-cream dark:hover:bg-lsc-brown/90'
                    }`}
                  >
                    <Icon aria-hidden="true" className="w-4 h-4" />
                    {variant.variant_type.replace('_', ' ')}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Lesson Content */}
        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
          {/* Article content */}
          {lesson.lesson_type === 'article' && (
            <div className="p-6 md:p-8 prose dark:prose-invert max-w-none">
              {(content as ArticleContent)?.body ? (
                <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize((content as ArticleContent).body!, DOMPURIFY_CONFIG) }} />
              ) : (content as ArticleContent)?.text ? (
                <div className="whitespace-pre-wrap">{(content as ArticleContent).text}</div>
              ) : (
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No content available.</p>
              )}
            </div>
          )}

          {/* Video content */}
          {lesson.lesson_type === 'video' && (
            <div className="p-6 md:p-8">
              {(content as VideoContent)?.video_url ? (
                <div className="aspect-video bg-black rounded-xl overflow-hidden">
                  <iframe
                    src={(content as VideoContent).video_url}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    title={`Video: ${lesson?.title || 'Lesson video'}`}
                  />
                </div>
              ) : (
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Video not available.</p>
              )}
              {(content as VideoContent)?.transcript && (
                <details className="mt-6">
                  <summary className="cursor-pointer text-lsc-orange dark:text-lsc-orange-light font-medium">
                    View Transcript
                  </summary>
                  <div className="mt-4 p-4 bg-lsc-cream dark:bg-lsc-dark rounded-xl text-sm whitespace-pre-wrap">
                    {(content as VideoContent).transcript}
                  </div>
                </details>
              )}
            </div>
          )}

          {/* Quiz content */}
          {lesson.lesson_type === 'quiz' && (
            <div className="p-6 md:p-8">
              <div className="space-y-8">
                {lesson.quiz_questions.map((question, qIndex) => {
                  const feedback = quizResult?.feedback?.find((f) => f.question_id === question.id);

                  return (
                    <div key={question.id} className="border-b border-lsc-border dark:border-earth-700 pb-6 last:border-0">
                      <p className="font-medium text-lsc-dark dark:text-lsc-cream mb-4">
                        {qIndex + 1}. {question.question_text}
                      </p>
                      <div className="space-y-2">
                        {question.options.map((option, oIndex) => {
                          const isSelected = quizAnswers[question.id] === oIndex;
                          const showCorrect = quizSubmitted && option.is_correct;
                          const showWrong = quizSubmitted && isSelected && !option.is_correct;
                          
                          return (
                            <button
                              key={oIndex}
                              onClick={() => handleQuizAnswer(question.id, oIndex)}
                              disabled={quizSubmitted}
                              className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-colors ${
                                showCorrect
                                  ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                                  : showWrong
                                  ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                                  : isSelected
                                  ? 'border-earth-500 bg-lsc-cream dark:bg-earth-800/20'
                                  : 'border-lsc-border dark:border-earth-700 hover:border-lsc-border dark:hover:border-earth-500'
                              }`}
                            >
                              <span className="flex items-center gap-3">
                                <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-sm ${
                                  isSelected ? 'border-lsc-orange bg-lsc-orange text-white' : 'border-lsc-border dark:border-earth-500'
                                }`}>
                                  {String.fromCharCode(65 + oIndex)}
                                </span>
                                <span className="text-lsc-dark dark:text-earth-300">{option.text}</span>
                                {showCorrect && <CheckCircle aria-hidden="true" className="w-5 h-5 text-green-500 dark:text-green-400 ml-auto" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {quizSubmitted && feedback && question.explanation && (
                        <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl text-sm text-blue-700 dark:text-blue-300">
                          <strong>Explanation:</strong> {question.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Quiz submit/results - aria-live for screen readers */}
              <div className="mt-8" role="region" aria-live="polite" aria-atomic="true">
                {!quizSubmitted ? (
                  <button
                    onClick={handleQuizSubmit}
                    disabled={Object.keys(quizAnswers).length < lesson.quiz_questions.length}
                    className="w-full md:w-auto bg-lsc-orange hover:bg-lsc-orange/90 disabled:bg-earth-400 text-white px-8 py-3 rounded-xl font-medium transition-colors"
                  >
                    Submit Answers
                  </button>
                ) : quizResult && (
                  <div className={`p-4 rounded-xl ${quizResult.passed ? 'bg-green-50 dark:bg-green-900/20' : 'bg-lsc-cream dark:bg-lsc-dark/20'}`}>
                    <p className={`font-medium ${quizResult.passed ? 'text-green-700 dark:text-green-300' : 'text-lsc-orange dark:text-lsc-orange-light'}`}>
                      {quizResult.passed ? 'Congratulations! You passed!' : 'Keep practicing!'}
                    </p>
                    <p className="text-sm mt-1 text-lsc-dark/70 dark:text-lsc-cream/80">
                      Score: {quizResult.score}/{quizResult.total_questions} ({quizResult.percentage}%)
                    </p>
                    {!quizResult.passed && (
                      <button
                        onClick={() => {
                          setQuizSubmitted(false);
                          setQuizResult(null);
                          setQuizAnswers({});
                        }}
                        className="mt-3 text-sm text-lsc-orange dark:text-lsc-orange-light hover:underline"
                      >
                        Try Again
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sandbox content */}
          {lesson.lesson_type === 'sandbox' && (
            <SandboxPlayer content={content as SandboxContent | null} onComplete={handleComplete} />
          )}
        </div>

        {/* Feedback Section */}
        {!feedbackSubmitted && (
          <div className="mt-8 bg-lsc-white dark:bg-earth-800 rounded-xl p-4 shadow-sm border border-lsc-border dark:border-earth-700">
            {!showFeedback ? (
              <div className="flex items-center justify-between">
                <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">{t('lessonViewer.wasThisLessonHelpful')}</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleFeedback('helpful')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-lg hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors"
                  >
                    <ThumbsUp className="w-4 h-4" />
                    Yes
                  </button>
                  <button
                    onClick={() => handleFeedback('not_helpful')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm bg-lsc-cream dark:bg-lsc-brown text-lsc-dark/70 dark:text-lsc-cream/70 rounded-lg hover:bg-lsc-cream/80 dark:hover:bg-lsc-brown/80 transition-colors"
                  >
                    <ThumbsDown className="w-4 h-4" />
                    No
                  </button>
                  <button
                    onClick={() => setShowFeedback(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange transition-colors"
                    title="Report an issue"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">Report an issue</span>
                  <button onClick={() => setShowFeedback(false)} className="text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream">
                    ×
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => handleFeedback('content_error')} className="px-3 py-1.5 text-sm bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream/80">
                    Content error
                  </button>
                  <button onClick={() => handleFeedback('broken_link')} className="px-3 py-1.5 text-sm bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream/80">
                    Broken link/media
                  </button>
                  <button onClick={() => handleFeedback('accessibility')} className="px-3 py-1.5 text-sm bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream/80">
                    Accessibility issue
                  </button>
                  <button onClick={() => handleFeedback('other')} className="px-3 py-1.5 text-sm bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream rounded-lg hover:bg-lsc-cream/80">
                    Other
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="mt-8 flex flex-col sm:flex-row justify-between gap-4">
          {/* Previous Lesson */}
          {prevLesson ? (
            <Link
              to={`/learn/course/${courseId}/lesson/${prevLesson.id}`}
              className="flex-1 flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange transition-colors group"
            >
              <ChevronLeft aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70 group-hover:text-lsc-orange" />
              <div className="flex-1 min-w-0">
                <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Previous</span>
                <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate group-hover:text-lsc-orange" title={prevLesson.title}>{prevLesson.title}</p>
              </div>
            </Link>
          ) : (
            <Link
              to={`/learn/course/${courseId}`}
              className="flex-1 flex items-center gap-3 p-4 bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 hover:border-lsc-orange dark:hover:border-lsc-orange transition-colors group"
            >
              <ArrowLeft aria-hidden="true" className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70 group-hover:text-lsc-orange" />
              <div className="flex-1 min-w-0">
                <span className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70">Back to</span>
                <p className="text-sm font-medium text-lsc-dark dark:text-lsc-cream truncate group-hover:text-lsc-orange">Course Overview</p>
              </div>
            </Link>
          )}

          {/* Next Lesson */}
          {nextLesson ? (
            <Link
              to={`/learn/course/${courseId}/lesson/${nextLesson.id}`}
              className="flex-1 flex items-center gap-3 p-4 bg-lsc-orange text-white rounded-xl hover:brightness-90 transition-all group"
            >
              <div className="flex-1 min-w-0 text-right">
                <span className="text-xs text-white/70">Next</span>
                <p className="text-sm font-medium truncate" title={nextLesson.title}>{nextLesson.title}</p>
              </div>
              <ChevronRight aria-hidden="true" className="w-5 h-5" />
            </Link>
          ) : (
            <Link
              to={`/learn/course/${courseId}`}
              className="flex-1 flex items-center gap-3 p-4 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-colors group"
            >
              <div className="flex-1 min-w-0 text-right">
                <span className="text-xs text-white/70">Finished!</span>
                <p className="text-sm font-medium">Back to Course</p>
              </div>
              <CheckCircle aria-hidden="true" className="w-5 h-5" />
            </Link>
          )}
        </div>

        {/* Lesson Progress Indicator */}
        {allLessons.length > 0 && (
          <div className="mt-4 text-center text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Lesson {currentIndex + 1} of {allLessons.length}
          </div>
        )}
      </div>
    </div>
  );
}