import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { 
  ArrowLeft, CheckCircle, Clock, AlertTriangle,
  FileText, Puzzle, Volume2, Eye, Type,
  ChevronLeft
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/PreferencesContext';
import api from '../services/api';
import toast from 'react-hot-toast';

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
  content: any;
}

interface Lesson {
  id: number;
  module_id: number;
  title: string;
  lesson_type: 'article' | 'video' | 'quiz' | 'sandbox';
  content: any;
  estimated_minutes: number | null;
  sensory_notes: string | null;
  variants: LessonVariant[];
  quiz_questions: QuizQuestion[];
}

const VARIANT_ICONS: Record<string, any> = {
  audio: Volume2,
  visual: Eye,
  text_only: Type,
  default: FileText,
};

export default function LessonViewerPage() {
  const { id: courseId, lessonId } = useParams<{ id: string; lessonId: string }>();
  // const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { preferences } = usePreferences();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [activeVariant, setActiveVariant] = useState<string>('default');
  
  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState<any>(null);

  useEffect(() => {
    if (lessonId && isAuthenticated) {
      fetchLesson();
    }
  }, [lessonId, isAuthenticated]);

  const fetchLesson = async () => {
    try {
      const data = await api.get(`/api/v1/learning/lessons/${lessonId}`);
      setLesson(data);
      // Set preferred variant if available
      if (preferences?.preferred_content_variant && 
          data.variants.some((v: LessonVariant) => v.variant_type === preferences.preferred_content_variant)) {
        setActiveVariant(preferences.preferred_content_variant);
      }
    } catch (err: any) {
      setError(err.message || 'Unable to load lesson');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    try {
      await api.post(`/api/v1/learning/lessons/${lessonId}/complete`);
      setCompleted(true);
    } catch {
      // Ignore errors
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
      const result = await api.post(`/api/v1/learning/lessons/${lessonId}/quiz/submit`, { answers });
      setQuizResult(result);
      setQuizSubmitted(true);
      if (result.passed) {
        setCompleted(true);
      }
    } catch {
      toast.error('Unable to submit quiz. Please try again.');
    }
  };

  const getActiveContent = () => {
    if (!lesson) return null;
    if (activeVariant === 'default') {
      return lesson.content;
    }
    const variant = lesson.variants.find(v => v.variant_type === activeVariant);
    return variant?.content || lesson.content;
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Please sign in to view this lesson.</p>
          <Link to="/account" className="text-lsc-orange dark:text-lsc-orange hover:underline">Sign In</Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-lsc-cream dark:bg-lsc-dark py-8 px-4">
        <div className="max-w-4xl mx-auto animate-pulse">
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
          <div className="bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 px-4 py-3 rounded-2xl">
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
          
          {completed ? (
            <span className="inline-flex items-center gap-2 text-green-600 dark:text-green-400 text-sm">
              <CheckCircle aria-hidden="true" className="w-5 h-5" />
              Completed
            </span>
          ) : (
            <button
              onClick={handleComplete}
              className="inline-flex items-center gap-2 bg-lsc-orange hover:brightness-90 text-white px-4 py-2 rounded-2xl text-sm font-medium transition-colors"
            >
              <CheckCircle aria-hidden="true" className="w-4 h-4" />
              Mark Complete
            </button>
          )}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Lesson Title */}
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-lsc-dark dark:text-lsc-cream mb-2">
            {lesson.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-lsc-dark/60 dark:text-lsc-cream/80">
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
          <div className="flex items-start gap-3 bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-200 dark:border-lsc-800 text-lsc-orange dark:text-lsc-orange px-4 py-3 rounded-2xl mb-6">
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
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-medium transition-colors ${
                  activeVariant === 'default'
                    ? 'bg-lsc-orange text-white'
                    : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-border hover:bg-lsc-cream dark:hover:bg-lsc-brown/90'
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
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-medium transition-colors ${
                      activeVariant === variant.variant_type
                        ? 'bg-lsc-orange text-white'
                        : 'bg-lsc-cream dark:bg-lsc-brown text-lsc-dark dark:text-lsc-border hover:bg-lsc-cream dark:hover:bg-lsc-brown/90'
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
        <div className="bg-lsc-white dark:bg-earth-800 rounded-2xl shadow-lg overflow-hidden">
          {/* Article content */}
          {lesson.lesson_type === 'article' && (
            <div className="p-6 md:p-8 prose dark:prose-invert max-w-none">
              {content?.body ? (
                <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(content.body) }} />
              ) : content?.text ? (
                <div className="whitespace-pre-wrap">{content.text}</div>
              ) : (
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">No content available.</p>
              )}
            </div>
          )}

          {/* Video content */}
          {lesson.lesson_type === 'video' && (
            <div className="p-6 md:p-8">
              {content?.video_url ? (
                <div className="aspect-video bg-black rounded-2xl overflow-hidden">
                  <iframe
                    src={content.video_url}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">Video not available.</p>
              )}
              {content?.transcript && (
                <details className="mt-6">
                  <summary className="cursor-pointer text-lsc-orange dark:text-lsc-orange font-medium">
                    View Transcript
                  </summary>
                  <div className="mt-4 p-4 bg-lsc-cream dark:bg-lsc-dark rounded-2xl text-sm whitespace-pre-wrap">
                    {content.transcript}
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
                  const feedback = quizResult?.feedback?.find((f: any) => f.question_id === question.id);
                  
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
                              className={`w-full text-left px-4 py-3 rounded-2xl border-2 transition-colors ${
                                showCorrect
                                  ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                                  : showWrong
                                  ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                                  : isSelected
                                  ? 'border-lsc-500 bg-lsc-cream dark:bg-earth-800/20'
                                  : 'border-lsc-border dark:border-earth-700 hover:border-lsc-border dark:hover:border-earth-500'
                              }`}
                            >
                              <span className="flex items-center gap-3">
                                <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-sm ${
                                  isSelected ? 'border-lsc-orange bg-lsc-orange text-white' : 'border-lsc-border dark:border-earth-500'
                                }`}>
                                  {String.fromCharCode(65 + oIndex)}
                                </span>
                                <span className="text-lsc-dark dark:text-lsc-border">{option.text}</span>
                                {showCorrect && <CheckCircle aria-hidden="true" className="w-5 h-5 text-green-500 dark:text-green-400 ml-auto" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {quizSubmitted && feedback && question.explanation && (
                        <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-2xl text-sm text-blue-700 dark:text-blue-300">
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
                    className="w-full md:w-auto bg-lsc-orange hover:bg-lsc-orange disabled:bg-earth-400 text-white px-8 py-3 rounded-2xl font-medium transition-colors"
                  >
                    Submit Answers
                  </button>
                ) : quizResult && (
                  <div className={`p-4 rounded-2xl ${quizResult.passed ? 'bg-green-50 dark:bg-green-900/20' : 'bg-lsc-cream dark:bg-lsc-dark/20'}`}>
                    <p className={`font-medium ${quizResult.passed ? 'text-green-700 dark:text-green-300' : 'text-lsc-orange dark:text-lsc-orange'}`}>
                      {quizResult.passed ? 'Congratulations! You passed!' : 'Keep practicing!'}
                    </p>
                    <p className="text-sm mt-1 text-lsc-dark/60 dark:text-lsc-cream/80">
                      Score: {quizResult.score}/{quizResult.total_questions} ({quizResult.percentage}%)
                    </p>
                    {!quizResult.passed && (
                      <button
                        onClick={() => {
                          setQuizSubmitted(false);
                          setQuizResult(null);
                          setQuizAnswers({});
                        }}
                        className="mt-3 text-sm text-lsc-orange dark:text-lsc-orange hover:underline"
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
            <div className="p-6 md:p-8">
              <div className="bg-lsc-cream dark:bg-lsc-dark rounded-2xl p-6 text-center">
                <Puzzle aria-hidden="true" className="w-12 h-12 mx-auto text-lsc-dark/70 dark:text-lsc-cream/80 mb-4" />
                <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
                  Interactive sandbox activities coming soon!
                </p>
                {content?.instructions && (
                  <div className="mt-4 text-left whitespace-pre-wrap text-sm">
                    {content.instructions}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="mt-8 flex justify-between">
          <Link
            to={`/learn/course/${courseId}`}
            className="inline-flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/80 hover:text-lsc-orange dark:hover:text-lsc-orange"
          >
            <ArrowLeft aria-hidden="true" className="w-5 h-5" />
            Course Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
