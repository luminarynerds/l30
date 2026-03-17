import { useState } from 'react';
import { Plus, Trash2, Check, GripVertical, AlertCircle, HelpCircle } from 'lucide-react';
import AccessibleFormField, { inputClasses, textareaClasses } from './AccessibleFormField';
import { useTranslation } from '@/i18n'

export interface QuizOption {
  text: string;
  is_correct: boolean;
}

export interface QuizQuestion {
  id?: number;
  question_text: string;
  question_type: 'multiple_choice' | 'true_false';
  options: QuizOption[];
  explanation: string;
  sort_order: number;
}

interface QuizQuestionEditorProps {
  questions: QuizQuestion[];
  onChange: (questions: QuizQuestion[]) => void;
  lessonId?: number;
  passingThreshold?: number;
}

/**
 * Accessible Quiz Question Editor
 *
 * Design Principles (Neurodivergent-first):
 * - Clear visual hierarchy with consistent spacing
 * - Large click targets (min 44x44px)
 * - Immediate visual feedback for correct answer selection
 * - Clear error states and validation messages
 * - Reduced cognitive load with logical grouping
 * - Screen reader support with proper ARIA labels
 */
export default function QuizQuestionEditor({
  questions,
  onChange,
  lessonId: _lessonId,
  passingThreshold = 70,
}: QuizQuestionEditorProps) {
  const { t } = useTranslation()
  // lessonId reserved for future server-side quiz persistence
  void _lessonId;
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(
    questions.length > 0 ? 0 : null
  );
  const [errors, setErrors] = useState<{ [key: number]: string[] }>({});

  const validateQuestion = (question: QuizQuestion, _index: number): string[] => {
    const questionErrors: string[] = [];

    if (!question.question_text.trim()) {
      questionErrors.push('Question text is required');
    }

    if (question.options.length < 2) {
      questionErrors.push('At least 2 answer options are required');
    }

    const hasCorrect = question.options.some((opt) => opt.is_correct);
    if (!hasCorrect) {
      questionErrors.push('At least one answer must be marked as correct');
    }

    const emptyOptions = question.options.filter((opt) => !opt.text.trim());
    if (emptyOptions.length > 0) {
      questionErrors.push('All answer options must have text');
    }

    return questionErrors;
  };

  const addQuestion = () => {
    const newQuestion: QuizQuestion = {
      question_text: '',
      question_type: 'multiple_choice',
      options: [
        { text: '', is_correct: false },
        { text: '', is_correct: false },
      ],
      explanation: '',
      sort_order: questions.length,
    };
    onChange([...questions, newQuestion]);
    setExpandedQuestion(questions.length);
  };

  const removeQuestion = (index: number) => {
    const updated = questions.filter((_, i) => i !== index);
    // Re-index sort_order
    const reindexed = updated.map((q, i) => ({ ...q, sort_order: i }));
    onChange(reindexed);
    setExpandedQuestion(null);

    // Clear errors for removed question
    const newErrors = { ...errors };
    delete newErrors[index];
    setErrors(newErrors);
  };

  const updateQuestion = (index: number, updates: Partial<QuizQuestion>) => {
    const updated = questions.map((q, i) =>
      i === index ? { ...q, ...updates } : q
    );
    onChange(updated);

    // Revalidate on change
    const questionErrors = validateQuestion(
      { ...questions[index], ...updates } as QuizQuestion,
      index
    );
    setErrors((prev) => ({ ...prev, [index]: questionErrors }));
  };

  const addOption = (questionIndex: number) => {
    const question = questions[questionIndex];
    if (!question) return;
    const newOptions = [
      ...question.options,
      { text: '', is_correct: false },
    ];
    updateQuestion(questionIndex, { options: newOptions });
  };

  const removeOption = (questionIndex: number, optionIndex: number) => {
    const question = questions[questionIndex];
    if (!question || question.options.length <= 2) {
      return; // Minimum 2 options
    }
    const newOptions = question.options.filter((_, i) => i !== optionIndex);
    updateQuestion(questionIndex, { options: newOptions });
  };

  const updateOption = (
    questionIndex: number,
    optionIndex: number,
    updates: Partial<QuizOption>
  ) => {
    const question = questions[questionIndex];
    if (!question) return;
    const newOptions = question.options.map((opt, i) =>
      i === optionIndex ? { ...opt, ...updates } : opt
    );
    updateQuestion(questionIndex, { options: newOptions });
  };

  const setCorrectAnswer = (questionIndex: number, optionIndex: number) => {
    const question = questions[questionIndex];
    if (!question) return;
    const newOptions = question.options.map((opt, i) => ({
      ...opt,
      is_correct: i === optionIndex,
    }));
    updateQuestion(questionIndex, { options: newOptions });
  };

  const moveQuestion = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === questions.length - 1)
    ) {
      return;
    }

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    const updated = [...questions];
    const currentItem = updated[index];
    const swapItem = updated[newIndex];
    if (currentItem && swapItem) {
      updated[index] = swapItem;
      updated[newIndex] = currentItem;
    }

    // Update sort_order
    const reindexed = updated.map((q, i) => ({ ...q, sort_order: i }));
    onChange(reindexed);
    setExpandedQuestion(newIndex);
  };

  return (
    <div className="space-y-4">
      {/* Header with info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-medium text-brand-dark dark:text-brand-cream">
            Quiz Questions
          </h3>
          <span className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
            ({questions.length} {questions.length === 1 ? 'question' : 'questions'})
          </span>
        </div>
        <button
          type="button"
          onClick={addQuestion}
          className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl font-medium hover:bg-brand-accent/90 focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 min-h-[44px]"
          aria-label={t('components.admin.quizQuestionEditor.addNewQuizQuestion')}
        >
          <Plus aria-hidden="true" className="w-4 h-4" />
          Add Question
        </button>
      </div>

      {/* Passing threshold info */}
      <div
        className="flex items-start gap-3 p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-xl text-sm"
        role="note"
      >
        <HelpCircle
          aria-hidden="true"
          className="w-5 h-5 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5"
        />
        <div className="text-earth-800 dark:text-brand-accent-light/80">
          <strong>Passing threshold:</strong> {passingThreshold}%
          <br />
          <span className="text-brand-accent dark:text-brand-accent-light">
            Learners need to answer at least{' '}
            {Math.ceil((passingThreshold / 100) * questions.length)} of{' '}
            {questions.length} questions correctly to pass.
          </span>
        </div>
      </div>

      {/* Questions list */}
      {questions.length === 0 ? (
        <div className="text-center py-12 bg-brand-cream dark:bg-brand-surface rounded-xl">
          <HelpCircle
            aria-hidden="true"
            className="w-12 h-12 mx-auto text-brand-dark/30 dark:text-brand-cream/30 mb-3"
          />
          <p className="text-brand-dark/70 dark:text-brand-cream/70 mb-4">
            No quiz questions yet
          </p>
          <button
            type="button"
            onClick={addQuestion}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brand-accent text-white rounded-xl font-medium hover:bg-brand-accent/90 min-h-[44px]"
          >
            <Plus aria-hidden="true" className="w-4 h-4" />
            Add First Question
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((question, qIndex) => {
            const isExpanded = expandedQuestion === qIndex;
            const questionErrors = errors[qIndex] || [];
            const hasErrors = questionErrors.length > 0;

            return (
              <div
                key={qIndex}
                className={`border-2 rounded-xl overflow-hidden transition-colors ${
                  hasErrors
                    ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/10'
                    : 'border-brand-border dark:border-earth-700 bg-brand-white dark:bg-earth-800'
                }`}
              >
                {/* Question header - always visible */}
                <button
                  type="button"
                  onClick={() => setExpandedQuestion(isExpanded ? null : qIndex)}
                  className="w-full flex items-center gap-3 p-4 hover:bg-brand-cream dark:hover:bg-brand-surface/50 min-h-[56px]"
                  aria-expanded={isExpanded}
                  aria-controls={`question-${qIndex}-content`}
                >
                  <GripVertical
                    aria-hidden="true"
                    className="w-4 h-4 text-brand-dark/30 dark:text-brand-cream/30"
                  />
                  <span className="w-8 h-8 rounded-full bg-brand-accent/10 flex items-center justify-center text-sm font-medium text-brand-accent flex-shrink-0">
                    {qIndex + 1}
                  </span>
                  <span className="flex-1 text-left text-brand-dark dark:text-brand-cream truncate">
                    {question.question_text || (
                      <span className="italic text-brand-dark/70 dark:text-brand-cream/70">
                        Untitled question
                      </span>
                    )}
                  </span>
                  {hasErrors && (
                    <AlertCircle
                      aria-hidden="true"
                      className="w-5 h-5 text-red-500 flex-shrink-0"
                    />
                  )}
                  <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70 flex-shrink-0">
                    {question.options.length} options
                  </span>
                </button>

                {/* Expanded content */}
                {isExpanded && (
                  <div
                    id={`question-${qIndex}-content`}
                    className="border-t border-brand-border dark:border-earth-700 p-4 space-y-4"
                  >
                    {/* Error messages */}
                    {hasErrors && (
                      <div
                        className="p-3 bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg"
                        role="alert"
                        aria-live="polite"
                      >
                        <p className="font-medium text-red-800 dark:text-red-200 mb-1">
                          Please fix the following:
                        </p>
                        <ul className="list-disc list-inside text-sm text-red-700 dark:text-red-300 space-y-1">
                          {questionErrors.map((err, i) => (
                            <li key={i}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Question text */}
                    <AccessibleFormField
                      label="Question Text"
                      id={`question-${qIndex}-text`}
                      required
                      error={
                        !question.question_text.trim()
                          ? 'Question text is required'
                          : undefined
                      }
                    >
                      <textarea
                        id={`question-${qIndex}-text`}
                        value={question.question_text}
                        onChange={(e) =>
                          updateQuestion(qIndex, { question_text: e.target.value })
                        }
                        placeholder={t('components.admin.quizQuestionEditor.enterYourQuestionHere')}
                        rows={2}
                        className={textareaClasses}
                      />
                    </AccessibleFormField>

                    {/* Question type */}
                    <AccessibleFormField
                      label="Question Type"
                      id={`question-${qIndex}-type`}
                    >
                      <select
                        id={`question-${qIndex}-type`}
                        value={question.question_type}
                        onChange={(e) =>
                          updateQuestion(qIndex, {
                            question_type: e.target.value as
                              | 'multiple_choice'
                              | 'true_false',
                          })
                        }
                        className={inputClasses}
                      >
                        <option value="multiple_choice">Multiple Choice</option>
                        <option value="true_false">True / False</option>
                      </select>
                    </AccessibleFormField>

                    {/* Answer options */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-sm font-medium text-brand-dark dark:text-brand-cream">
                          Answer Options
                          <span className="text-red-500 ml-1" aria-hidden="true">
                            *
                          </span>
                        </label>
                        <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70">
                          Click the circle to mark correct answer
                        </span>
                      </div>

                      <div className="space-y-2" role="group" aria-label="Answer options">
                        {question.options.map((option, oIndex) => (
                          <div
                            key={oIndex}
                            className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-colors ${
                              option.is_correct
                                ? 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20'
                                : 'border-brand-border dark:border-earth-700 bg-brand-cream dark:bg-brand-surface'
                            }`}
                          >
                            {/* Correct answer selector */}
                            <button
                              type="button"
                              onClick={() => setCorrectAnswer(qIndex, oIndex)}
                              className={`w-8 h-8 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                                option.is_correct
                                  ? 'border-green-500 bg-green-500 text-white focus:ring-green-500'
                                  : 'border-brand-dark/30 dark:border-brand-cream/30 hover:border-brand-accent focus:ring-brand-accent'
                              }`}
                              aria-label={`Mark option ${oIndex + 1} as ${
                                option.is_correct ? 'incorrect' : 'correct'
                              } answer`}
                              aria-pressed={option.is_correct}
                            >
                              {option.is_correct && (
                                <Check aria-hidden="true" className="w-4 h-4" />
                              )}
                            </button>

                            {/* Option letter */}
                            <span className="text-sm font-medium text-brand-dark/70 dark:text-brand-cream/70 w-6 flex-shrink-0">
                              {String.fromCharCode(65 + oIndex)}.
                            </span>

                            {/* Option text input */}
                            <input
                              type="text"
                              value={option.text}
                              onChange={(e) =>
                                updateOption(qIndex, oIndex, { text: e.target.value })
                              }
                              placeholder={`Option ${String.fromCharCode(65 + oIndex)}`}
                              className={`flex-1 ${inputClasses}`}
                              aria-label={`Option ${String.fromCharCode(65 + oIndex)} text`}
                            />

                            {/* Remove option */}
                            {question.options.length > 2 && (
                              <button
                                type="button"
                                onClick={() => removeOption(qIndex, oIndex)}
                                className="p-2 text-red-500 hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/30 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
                                aria-label={`Remove option ${String.fromCharCode(
                                  65 + oIndex
                                )}`}
                              >
                                <Trash2 aria-hidden="true" className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Add option button */}
                      {question.options.length < 6 && (
                        <button
                          type="button"
                          onClick={() => addOption(qIndex)}
                          className="mt-2 inline-flex items-center gap-2 px-3 py-2 text-sm text-brand-accent hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg min-h-[44px]"
                        >
                          <Plus aria-hidden="true" className="w-4 h-4" />
                          Add Option
                        </button>
                      )}
                    </div>

                    {/* Explanation */}
                    <AccessibleFormField
                      label="Explanation"
                      id={`question-${qIndex}-explanation`}
                      helpText="Shown to learners after they answer (optional but recommended)"
                    >
                      <textarea
                        id={`question-${qIndex}-explanation`}
                        value={question.explanation}
                        onChange={(e) =>
                          updateQuestion(qIndex, { explanation: e.target.value })
                        }
                        placeholder={t('components.admin.quizQuestionEditor.explainWhyTheCorrectAnswer')}
                        rows={2}
                        className={textareaClasses}
                      />
                    </AccessibleFormField>

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-4 border-t border-brand-border dark:border-earth-700">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => moveQuestion(qIndex, 'up')}
                          disabled={qIndex === 0}
                          className="px-3 py-2 text-sm text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
                          aria-label="Move question up"
                        >
                          Move Up
                        </button>
                        <button
                          type="button"
                          onClick={() => moveQuestion(qIndex, 'down')}
                          disabled={qIndex === questions.length - 1}
                          className="px-3 py-2 text-sm text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-brand-surface rounded-lg disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
                          aria-label="Move question down"
                        >
                          Move Down
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeQuestion(qIndex)}
                        className="inline-flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/30 rounded-lg min-h-[44px]"
                        aria-label={`Delete question ${qIndex + 1}`}
                      >
                        <Trash2 aria-hidden="true" className="w-4 h-4" />
                        Delete Question
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
