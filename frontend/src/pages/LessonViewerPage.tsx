import * as Sentry from "@sentry/browser"
import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { MarkdownContent } from '../components/learning/MarkdownContent';
import { API_BASE } from '@/api/types';
import {
  ArrowLeft, CheckCircle, Clock, AlertTriangle,
  FileText,
  ChevronLeft, ChevronRight, Bookmark, BookmarkCheck,
  ThumbsUp, ThumbsDown, Flag, Keyboard
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/PreferencesContext';
import api from '../api/api';
import toast from 'react-hot-toast';
import { addToRecentlyViewed, setLastLesson } from '../services/learning-storage';
import { useTranslation} from '@/i18n'
import { SandboxPlayer } from '../components/learning/SandboxPlayer'
import { getBookmarks, toggleBookmark } from '../components/learning/lesson-bookmarks'
import {
  DOMPURIFY_CONFIG,
  VARIANT_ICONS,
  type Lesson,
  type CourseLesson,
  type CourseStructure,
  type QuizResult,
  type ArticleContent,
  type VideoContent,
  type SandboxContent,
} from '../components/learning/lesson-types'

// eslint-disable-next-line complexity
export default function LessonViewerPage() {
  const { t } = useTranslation()
  const { id: courseId, lessonId } = useParams<{ id: string; lessonId: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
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

  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);

  const allLessons = courseStructure?.modules.flatMap(m => m.lessons) || [];
  const currentIndex = allLessons.findIndex(l => l.id === Number(lessonId));
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;

  const goToLesson = useCallback((lesson: CourseLesson | null) => {
    if (lesson && courseId) {
      navigate(`/learn/course/${courseId}/lesson/${lesson.id}`);
    }
  }, [courseId, navigate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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
        addToRecentlyViewed({ id: data.id, title: data.title });
      }).catch((err) => {
        Sentry.captureException(err instanceof Error ? err : new Error(String(err)));
        setError('Unable to load course structure');
      });
    }
  }, [courseId, isAuthenticated]);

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
      if (preferences?.preferred_content_variant &&
          data.variants.some((v: { variant_type: string }) => v.variant_type === preferences.preferred_content_variant)) {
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
          <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{t('lessonViewer.pleaseSignInToView')}</p>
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
      <div className="bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link
            to={`/learn/course/${courseId}`}
            className="inline-flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-orange dark:hover:text-lsc-orange"
          >
            <ChevronLeft aria-hidden="true" className="w-5 h-5" />
            Back to Course
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowKeyboardHelp(true)}
              className="p-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream rounded-lg"
              aria-label={t('aria.lessonViewer.keyboardShortcuts')}
              title="Keyboard shortcuts (?)"
            >
              <Keyboard aria-hidden="true" className="w-5 h-5" />
            </button>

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
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            {lesson.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            {lesson.estimated_minutes && (
              <span className="flex items-center gap-1">
                <Clock aria-hidden="true" className="w-4 h-4" />
                ~{lesson.estimated_minutes} min
              </span>
            )}
          </div>
        </div>

        {lesson.sensory_notes && (
          <div className="flex items-start gap-3 bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-800 text-lsc-orange dark:text-lsc-orange-light px-4 py-3 rounded-xl mb-6">
            <AlertTriangle aria-hidden="true" className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <div>
              <strong className="font-medium">Sensory Note:</strong> {lesson.sensory_notes}
            </div>
          </div>
        )}

        {lesson.variants.length > 0 && (
          <div className="bg-lsc-white dark:bg-earth-800 rounded-xl p-4 mb-6 shadow-sm">
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-3">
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

        <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg overflow-hidden">
          {lesson.lesson_type === 'article' && (
            <div className="p-6 md:p-8 prose dark:prose-invert max-w-none">
              {(content as ArticleContent)?.body ? (
                <MarkdownContent content={(content as ArticleContent).body!} />
              ) : (content as ArticleContent)?.text ? (
                <div className="whitespace-pre-wrap">{(content as ArticleContent).text}</div>
              ) : (
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">No content available.</p>
              )}
            </div>
          )}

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
                <p className="text-lsc-dark/70 dark:text-lsc-cream/70">Video not available.</p>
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
                                  isSelected ? 'border-lsc-orange bg-lsc-orange text-white' : 'border-lsc-border dark:border-earth-700'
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
                    <p className="text-sm mt-1 text-lsc-dark/70 dark:text-lsc-cream/70">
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

          {lesson.lesson_type === 'sandbox' && (
            <SandboxPlayer content={content as SandboxContent | null} onComplete={handleComplete} />
          )}
        </div>

        {/* Facilitator Notes - staff only */}
        {lesson.facilitator_notes && user?.role && ['staff', 'admin', 'super_admin'].includes(user.role) && (
          <div className="mt-6 bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-dashed border-lsc-orange/30 dark:border-lsc-orange/20 overflow-hidden">
            <details className="group">
              <summary className="cursor-pointer p-4 text-sm font-medium text-lsc-orange dark:text-lsc-orange-light flex items-center gap-2">
                <FileText aria-hidden="true" className="w-4 h-4" />
                Facilitator Notes
                <ChevronDown aria-hidden="true" className="w-4 h-4 group-open:rotate-180 transition-transform" />
              </summary>
              <div className="px-4 pb-4 prose dark:prose-invert max-w-none text-sm">
                <MarkdownContent content={lesson.facilitator_notes} />
              </div>
            </details>
          </div>
        )}

        {/* Placement recommendation for weighted quiz scores */}
        {quizSubmitted && quizResult && (quizResult as any).weighted_score > 0 && (
          <div role="status" aria-live="polite" className="mt-6 p-4 bg-lsc-cream dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700">
            <h3 className="font-medium text-lsc-dark dark:text-lsc-cream mb-2">Your Recommended Starting Point</h3>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              {(() => {
                const ws = (quizResult as any).weighted_score ?? 0;
                if (ws > 35) return "Start with Course 3: The Scanner & The Stack -- you're ready to build tools, and the library needs you to.";
                if (ws > 20) return "Start with Course 2: The Reference Interview vs. The Chatbot -- you're ready to test your judgment against the machine.";
                return "Start with Course 1: AI for the Exhausted -- designed for skeptical and overworked staff who want relevance before theory.";
              })()}
            </p>
            <p className="text-xs text-lsc-dark/50 dark:text-lsc-cream/50 mt-2">
              This is a suggestion, not a gate. You are in charge of your pace.
            </p>
          </div>
        )}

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

        <div className="mt-8 flex flex-col sm:flex-row justify-between gap-4">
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

        {allLessons.length > 0 && (
          <div className="mt-4 text-center text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            Lesson {currentIndex + 1} of {allLessons.length}
          </div>
        )}
      </div>
    </div>
  );
}
