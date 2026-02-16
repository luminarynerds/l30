import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { learningApi } from '@/api/learning-api';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface QuizQuestion {
  id: number;
  question_text: string;
  question_type: string;
  options: Array<{ text: string }>;
  explanation?: string;
  sort_order: number;
}

interface QuizComponentProps {
  lessonId: number;
  onSuccess?: (score: number, percentage: number, passed: boolean) => void;
}

interface QuizResult {
  score: number;
  total_questions: number;
  percentage: number;
  passed: boolean;
  feedback: Array<{
    question_id: number;
    question_text: string;
    selected_option_index: number;
    is_correct: boolean;
    correct_option_text?: string;
    explanation?: string;
  }>;
}

type QuizState = 'loading' | 'questions' | 'results';

export const QuizComponent: React.FC<QuizComponentProps> = ({ lessonId, onSuccess }) => {
  const [state, setState] = useState<QuizState>('loading');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadQuestions();
  }, [lessonId]);

  const loadQuestions = async () => {
    setState('loading');
    try {
      const response = await learningApi.startQuiz(lessonId);
      setQuestions(response.questions || []);
      setState('questions');
    } catch (error: any) {
      toast({
        title: 'Error',
        description: 'Failed to load quiz questions',
        variant: 'destructive',
      });
    }
  };

  const handleAnswerSelect = (questionId: number, optionIndex: number) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: optionIndex
    }));
  };

  const handleSubmit = async () => {
    // Validate all questions answered
    if (Object.keys(answers).length !== questions.length) {
      toast({
        title: 'Incomplete',
        description: 'Please answer all questions before submitting',
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    try {
      const submission = {
        answers: Object.entries(answers).map(([qId, optionIndex]) => ({
          question_id: parseInt(qId),
          selected_option_index: optionIndex,
        }))
      };

      const response = await learningApi.submitQuiz(lessonId, submission);
      setResult(response);
      setState('results');
      onSuccess?.(response.score, response.percentage, response.passed);
    } catch (error: any) {
      toast({
        title: 'Submission Failed',
        description: error.response?.data?.detail || 'Failed to submit quiz',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (state === 'loading') {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center h-32">
            <p>Loading quiz questions...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (state === 'results' && result) {
    return (
      <div className="space-y-6">
        <Card className={result.passed ? 'border-green-200 bg-green-50' : 'border-yellow-200 bg-yellow-50'}>
          <CardHeader>
            <CardTitle className={result.passed ? 'text-green-900' : 'text-yellow-900'}>
              Quiz Completed
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center">
              <p className="text-4xl font-bold">{result.percentage.toFixed(1)}%</p>
              <p className="text-lg font-semibold mt-2">
                {result.score} out of {result.total_questions} correct
              </p>
              {result.passed ? (
                <div className="mt-4 flex items-center justify-center gap-2 text-green-700">
                  <CheckCircle className="w-5 h-5" />
                  <span>Passed! Great job!</span>
                </div>
              ) : (
                <div className="mt-4 flex items-center justify-center gap-2 text-yellow-700">
                  <AlertCircle className="w-5 h-5" />
                  <span>Not quite there yet. Review and try again.</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Answer Review</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {result.feedback.map((item) => (
              <div key={item.question_id} className="border-l-4 pl-4 py-2"
                   style={{borderColor: item.is_correct ? '#10b981' : '#ef4444'}}>
                <p className="font-semibold mb-2">{item.question_text}</p>
                <div className="flex items-center gap-2 mb-2">
                  {item.is_correct ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <span className={item.is_correct ? 'text-green-700' : 'text-red-700'}>
                    {item.is_correct ? 'Correct' : 'Incorrect'}
                  </span>
                </div>
                {!item.is_correct && item.correct_option_text && (
                  <p className="text-sm text-gray-700 mb-2">
                    <strong>Correct answer:</strong> {item.correct_option_text}
                  </p>
                )}
                {item.explanation && (
                  <p className="text-sm text-gray-600 italic">{item.explanation}</p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Button onClick={() => {
          setAnswers({});
          setState('questions');
        }} className="w-full">
          Retake Quiz
        </Button>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quiz: Answer the questions below</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {questions.map((question, idx) => (
          <div key={question.id} className="border-b pb-6 last:border-b-0">
            <p className="font-semibold mb-4">
              Question {idx + 1}: {question.question_text}
            </p>
            <div className="space-y-2">
              {question.options.map((option, optionIdx) => (
                <label key={optionIdx} className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                       style={{borderColor: answers[question.id] === optionIdx ? '#3b82f6' : '#e5e7eb',
                               backgroundColor: answers[question.id] === optionIdx ? '#eff6ff' : undefined}}>
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    checked={answers[question.id] === optionIdx}
                    onChange={() => handleAnswerSelect(question.id, optionIdx)}
                    className="w-4 h-4"
                  />
                  <span className="ml-3">{option.text}</span>
                </label>
              ))}
            </div>
          </div>
        ))}

        <Button
          onClick={handleSubmit}
          disabled={submitting || Object.keys(answers).length !== questions.length}
          className="w-full mt-6"
        >
          {submitting ? 'Submitting...' : 'Submit Quiz'}
        </Button>
      </CardContent>
    </Card>
  );
};
