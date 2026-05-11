/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { learningAPI, type QuizQuestion, type QuizResult } from '@/api/learning-api';
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useTranslation} from '@/i18n'

interface QuizComponentProps {
  lessonId: number;
  onSuccess?: (score: number, percentage: number, passed: boolean) => void;
}

type QuizState = 'loading' | 'questions' | 'results';

export const QuizComponent: React.FC<QuizComponentProps> = ({ lessonId, onSuccess }) => {
  const { t } = useTranslation()
  const [state, setState] = useState<QuizState>('loading');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadQuestions();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  const loadQuestions = async () => {
    setState('loading');
    try {
      const response = await learningAPI.getLesson(lessonId);
      setQuestions(response.questions || []);
      setState('questions');
    } catch {
      toast.error(t('components.learning.quiz.failedToLoadQuizQuestions'));
    }
  };

  const handleAnswerSelect = (questionId: number, optionIndex: number) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: optionIndex
    }));
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length !== questions.length) {
      toast.error(t('components.learning.quiz.pleaseAnswerAllQuestionsBefore'));
      return;
    }

    setSubmitting(true);
    try {
      const submission: Record<string, string> = {}
      for (const [qId, optionIndex] of Object.entries(answers)) {
        submission[qId] = String(optionIndex)
      }

      const response = await learningAPI.submitQuiz(lessonId, submission);
      setResult(response);
      setState('results');
      onSuccess?.(response.score, response.percentage, response.passed);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : t('toast.learning.failedToSubmitQuiz'));
    } finally {
      setSubmitting(false);
    }
  };

  if (state === 'loading') {
    return <Card><CardContent className="pt-6"><div className="flex items-center justify-center h-32"><p>Loading quiz questions...</p></div></CardContent></Card>;
  }

  if (state === 'results' && result) {
    return (
      <div className="space-y-6">
        <Card className={result.passed ? 'border-status-success-200 dark:border-status-success-800 bg-status-success-50 dark:bg-status-success-900/20' : 'border-status-warning-200 dark:border-status-warning-800 bg-status-warning-50 dark:bg-status-warning-900/20'}>
          <CardHeader><CardTitle className={result.passed ? 'text-status-success-900 dark:text-status-success-300' : 'text-status-warning-900 dark:text-status-warning-300'}>Quiz Completed</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center">
              <p className="text-4xl font-bold">{(result.percentage ?? 0).toFixed(1)}%</p>
              <p className="text-lg font-semibold mt-2">{result.score} out of {result.total_questions} correct</p>
              {result.passed ? <div className="mt-4 flex items-center justify-center gap-2 text-status-success-700 dark:text-status-success-300"><CheckCircle className="w-5 h-5" /><span>Passed! Great job!</span></div> : <div className="mt-4 flex items-center justify-center gap-2 text-status-warning-700 dark:text-status-warning-300"><AlertCircle className="w-5 h-5" /><span>{t('components.learning.quiz.notQuiteThereYetReview')}</span></div>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Answer Review</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {(result.feedback ?? []).map((item: { question_id: number; correct: boolean; explanation?: string }) => {
              const questionText = questions.find((q) => q.id === item.question_id)?.question_text || `Question ${item.question_id}`;
              return (
                <div key={item.question_id} className={`border-l-4 pl-4 py-2 ${item.correct ? 'border-forest-500' : 'border-status-danger-400'}`}>
                  <p className="font-semibold mb-2">{questionText}</p>
                  <div className="flex items-center gap-2 mb-2">
                    {item.correct ? <CheckCircle className="w-5 h-5 text-status-success-600" /> : <XCircle className="w-5 h-5 text-status-danger-600" />}
                    <span className={item.correct ? 'text-status-success-700 dark:text-status-success-300' : 'text-status-danger-700 dark:text-status-danger-300'}>{item.correct ? 'Correct' : 'Incorrect'}</span>
                  </div>
                  {item.explanation && <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 italic">{item.explanation}</p>}
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Button onClick={() => { setAnswers({}); loadQuestions(); }} className="w-full">Retake Quiz</Button>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle>{t('components.learning.quiz.quizAnswerTheQuestionsBelow')}</CardTitle></CardHeader>
      <CardContent className="space-y-6">
        {questions.map((question, idx) => (
          <fieldset key={question.id} className="border-b pb-6 last:border-b-0 border-none p-0 m-0">
            <legend className="font-semibold mb-4">Question {idx + 1}: {question.question_text}</legend>
            <div className="space-y-2" role="radiogroup">
              {question.options.map((option, optionIdx) => (
                <label key={optionIdx} className={`flex items-center p-3 border rounded-lg cursor-pointer hover:bg-earth-50 dark:bg-earth-900 dark:hover:bg-earth-800 ${answers[question.id] === optionIdx ? 'border-sage-500 bg-sage-50 dark:bg-sage-900/20' : 'border-lsc-border dark:border-earth-600'}`}>
                  <input type="radio" name={`question-${question.id}`} checked={answers[question.id] === optionIdx} onChange={() => handleAnswerSelect(question.id, optionIdx)} className="w-4 h-4" />
                  <span className="ml-3">{option.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <Button onClick={handleSubmit} disabled={submitting || Object.keys(answers).length !== questions.length} className="w-full mt-6">{submitting ? 'Submitting...' : 'Submit Quiz'}</Button>
      </CardContent>
    </Card>
  );
};
