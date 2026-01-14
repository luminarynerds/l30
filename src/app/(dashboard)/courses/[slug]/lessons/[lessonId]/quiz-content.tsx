"use client";

import { useState, useTransition } from "react";
import { CheckCircle, XCircle, HelpCircle, Trophy, RefreshCcw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { submitQuiz } from "@/app/actions/quiz";

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
}

interface QuizConfig {
  passingScore?: number;
  questions?: QuizQuestion[];
}

interface QuizContentProps {
  content: string | null;
  lessonId: string;
}

interface QuizResult {
  score: number;
  passed: boolean;
  correctAnswers: number;
  totalQuestions: number;
  results: Array<{
    questionId: string;
    correct: boolean;
    selectedAnswer: number;
    correctAnswer: number;
    explanation?: string;
  }>;
}

function parseQuizContent(content: string | null): { questions: QuizQuestion[]; passingScore: number } {
  if (!content) return { questions: [], passingScore: 70 };
  try {
    const parsed = JSON.parse(content);
    // Handle both array format and object format with questions property
    if (Array.isArray(parsed)) {
      return {
        questions: parsed.map((q, i) => ({
          id: q.id || `q-${i}`,
          question: q.question || "",
          options: Array.isArray(q.options) ? q.options : [],
          correctAnswer: typeof q.correctAnswer === "number" ? q.correctAnswer : 0,
          explanation: q.explanation,
        })),
        passingScore: 70,
      };
    }
    // Object format with questions array
    const config = parsed as QuizConfig;
    const questions = (config.questions || []).map((q, i) => ({
      id: q.id || `q-${i}`,
      question: q.question || "",
      options: Array.isArray(q.options) ? q.options : [],
      correctAnswer: typeof q.correctAnswer === "number" ? q.correctAnswer : 0,
      explanation: q.explanation,
    }));
    return {
      questions,
      passingScore: config.passingScore ?? 70,
    };
  } catch {
    return { questions: [], passingScore: 70 };
  }
}

export function QuizContent({ content, lessonId }: QuizContentProps) {
  const { questions, passingScore } = parseQuizContent(content);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [showResults, setShowResults] = useState(false);
  const [submitted, setSubmitted] = useState<Record<string, boolean>>({});
  const [quizResult, setQuizResult] = useState<QuizResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (questions.length === 0) {
    return (
      <div className="text-center py-12">
        <HelpCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Quiz Coming Soon</h3>
        <p className="text-muted-foreground">
          This quiz has not been set up yet. Mark this lesson complete to continue.
        </p>
      </div>
    );
  }

  const question = questions[currentQuestion];
  const isAnswered = submitted[question.id];
  const selectedAnswer = selectedAnswers[question.id];
  const isCorrect = selectedAnswer === question.correctAnswer;

  const handleSelectAnswer = (index: number) => {
    if (submitted[question.id]) return;
    setSelectedAnswers((prev) => ({ ...prev, [question.id]: index }));
  };

  const handleSubmitAnswer = () => {
    if (selectedAnswers[question.id] === undefined) return;
    setSubmitted((prev) => ({ ...prev, [question.id]: true }));
  };

  const handleNextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion((prev) => prev + 1);
    } else {
      handleFinishQuiz();
    }
  };

  const handleFinishQuiz = () => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await submitQuiz(lessonId, selectedAnswers);
        setQuizResult(result);
        setShowResults(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to submit quiz");
      }
    });
  };

  const handlePreviousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion((prev) => prev - 1);
    }
  };

  const handleRetry = () => {
    setSelectedAnswers({});
    setSubmitted({});
    setShowResults(false);
    setQuizResult(null);
    setCurrentQuestion(0);
    setError(null);
  };

  const correctCount = questions.filter(
    (q) => submitted[q.id] && selectedAnswers[q.id] === q.correctAnswer
  ).length;

  if (showResults && quizResult) {
    return (
      <div className="space-y-8">
        {/* Score header */}
        <div className="text-center py-8 space-y-4">
          <div>
            {quizResult.passed ? (
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 dark:bg-green-500/20 mb-4">
                <Trophy className="h-10 w-10 text-green-600 dark:text-green-400" />
              </div>
            ) : (
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-amber-100 dark:bg-amber-500/20 mb-4">
                <RefreshCcw className="h-10 w-10 text-amber-600 dark:text-amber-400" />
              </div>
            )}
            <h3 className="text-2xl font-bold mb-2">
              {quizResult.passed ? "You Passed!" : "Keep Practicing!"}
            </h3>
            <p className="text-4xl font-bold text-primary mb-2">{quizResult.score}%</p>
            <p className="text-muted-foreground">
              {quizResult.correctAnswers} of {quizResult.totalQuestions} correct
            </p>
            <Badge variant={quizResult.passed ? "default" : "secondary"} className="mt-2">
              {quizResult.passed ? "Lesson Complete" : `Need ${passingScore}% to pass`}
            </Badge>
          </div>
        </div>

        {/* Results breakdown */}
        <div className="space-y-4">
          <h4 className="font-semibold">Question Review</h4>
          {quizResult.results.map((result, index) => {
            const q = questions.find((q) => q.id === result.questionId) || questions[index];
            return (
              <Card key={result.questionId} className={cn(
                "border-l-4",
                result.correct ? "border-l-green-500" : "border-l-red-500"
              )}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-4">
                    <p className="font-medium">{q?.question}</p>
                    {result.correct ? (
                      <CheckCircle className="h-5 w-5 text-green-500 shrink-0" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500 shrink-0" />
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <p>
                      Your answer: <span className={result.correct ? "text-green-600" : "text-red-600"}>
                        {q?.options[result.selectedAnswer] || "Not answered"}
                      </span>
                    </p>
                    {!result.correct && (
                      <p>
                        Correct answer: <span className="text-green-600">
                          {q?.options[result.correctAnswer]}
                        </span>
                      </p>
                    )}
                  </div>
                  {result.explanation && (
                    <p className="text-sm bg-muted/50 rounded p-2 mt-2">
                      <span className="font-medium">Explanation:</span> {result.explanation}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Retry button */}
        {!quizResult.passed && (
          <div className="flex justify-center pt-4">
            <Button onClick={handleRetry} className="gap-2">
              <RefreshCcw className="h-4 w-4" />
              Try Again
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <Card className="bg-red-50 border-red-200 dark:bg-red-500/10 dark:border-red-500/20">
          <CardContent className="p-4 text-red-600 dark:text-red-400">
            {error}
          </CardContent>
        </Card>
      )}

      {/* Progress indicator */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Question {currentQuestion + 1} of {questions.length}</span>
        <span>{correctCount} correct so far</span>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">{question.question}</h3>

        {/* Options */}
        <div className="space-y-3">
          {question.options.map((option, index) => {
            const isSelected = selectedAnswer === index;
            const showCorrect = isAnswered && index === question.correctAnswer;
            const showWrong = isAnswered && isSelected && !isCorrect;

            return (
              <button
                key={index}
                onClick={() => handleSelectAnswer(index)}
                disabled={isAnswered}
                className={cn(
                  "w-full text-left p-4 rounded-lg border-2 transition-colors",
                  !isAnswered && isSelected && "border-primary bg-primary/5",
                  !isAnswered && !isSelected && "border-border hover:border-muted-foreground",
                  showCorrect && "border-green-500 bg-green-50 dark:bg-green-500/10",
                  showWrong && "border-red-500 bg-red-50 dark:bg-red-500/10",
                  isAnswered && !showCorrect && !showWrong && "opacity-50"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="shrink-0 w-6 h-6 rounded-full border flex items-center justify-center text-sm font-medium">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span>{option}</span>
                  {showCorrect && <CheckCircle className="h-5 w-5 text-green-500 ml-auto" />}
                  {showWrong && <XCircle className="h-5 w-5 text-red-500 ml-auto" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Explanation */}
        {isAnswered && question.explanation && (
          <Card className="bg-muted/50">
            <CardContent className="p-4">
              <p className="text-sm">
                <span className="font-medium">Explanation: </span>
                {question.explanation}
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-4 border-t">
        <Button
          variant="outline"
          onClick={handlePreviousQuestion}
          disabled={currentQuestion === 0}
        >
          Previous
        </Button>

        {!isAnswered ? (
          <Button
            onClick={handleSubmitAnswer}
            disabled={selectedAnswer === undefined}
          >
            Submit Answer
          </Button>
        ) : (
          <Button onClick={handleNextQuestion} disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : currentQuestion === questions.length - 1 ? (
              "Finish Quiz"
            ) : (
              "Next Question"
            )}
          </Button>
        )}
      </div>

      {/* Passing score note */}
      <p className="text-center text-xs text-muted-foreground">
        Score {passingScore}% or higher to complete this lesson
      </p>
    </div>
  );
}
