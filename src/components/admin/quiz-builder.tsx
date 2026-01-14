"use client";

import { Plus, Trash2, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
};

type QuizData = {
  questions: QuizQuestion[];
  passingScore?: number;
};

interface QuizBuilderProps {
  value: QuizData;
  onChange: (value: QuizData) => void;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `q_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function QuizBuilder({ value, onChange }: QuizBuilderProps) {
  const passingScore = value.passingScore ?? 70;

  const updatePassingScore = (score: number) => {
    onChange({
      ...value,
      passingScore: Math.min(100, Math.max(0, score)),
    });
  };

  const addQuestion = () => {
    const newQuestion: QuizQuestion = {
      id: generateId(),
      question: "",
      options: ["", ""],
      correctAnswer: 0,
    };
    onChange({
      ...value,
      questions: [...value.questions, newQuestion],
    });
  };

  const removeQuestion = (questionId: string) => {
    onChange({
      ...value,
      questions: value.questions.filter((q) => q.id !== questionId),
    });
  };

  const updateQuestion = (questionId: string, updates: Partial<QuizQuestion>) => {
    onChange({
      ...value,
      questions: value.questions.map((q) =>
        q.id === questionId ? { ...q, ...updates } : q
      ),
    });
  };

  const addOption = (questionId: string) => {
    const question = value.questions.find((q) => q.id === questionId);
    if (!question) return;
    updateQuestion(questionId, {
      options: [...question.options, ""],
    });
  };

  const removeOption = (questionId: string, optionIndex: number) => {
    const question = value.questions.find((q) => q.id === questionId);
    if (!question || question.options.length <= 2) return;

    const newOptions = question.options.filter((_, i) => i !== optionIndex);
    let newCorrectAnswer = question.correctAnswer;

    if (optionIndex === question.correctAnswer) {
      newCorrectAnswer = 0;
    } else if (optionIndex < question.correctAnswer) {
      newCorrectAnswer = question.correctAnswer - 1;
    }

    updateQuestion(questionId, {
      options: newOptions,
      correctAnswer: newCorrectAnswer,
    });
  };

  const updateOption = (questionId: string, optionIndex: number, optionValue: string) => {
    const question = value.questions.find((q) => q.id === questionId);
    if (!question) return;
    const newOptions = [...question.options];
    newOptions[optionIndex] = optionValue;
    updateQuestion(questionId, { options: newOptions });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Quiz Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <label htmlFor="passing-score" className="text-sm font-medium whitespace-nowrap">
              Passing Score
            </label>
            <Input
              id="passing-score"
              type="number"
              min={0}
              max={100}
              value={passingScore}
              onChange={(e) => updatePassingScore(parseInt(e.target.value) || 0)}
              className="w-24"
            />
            <span className="text-sm text-muted-foreground">%</span>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {value.questions.map((question, questionIndex) => (
          <Card key={question.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 text-muted-foreground/50" />
                  <CardTitle className="text-base">Question {questionIndex + 1}</CardTitle>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeQuestion(question.id)}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Question Text</label>
                <Input
                  value={question.question}
                  onChange={(e) => updateQuestion(question.id, { question: e.target.value })}
                  placeholder="Enter your question..."
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-1.5 block">Answer Options</label>
                <div className="space-y-2">
                  {question.options.map((option, optionIndex) => (
                    <div key={optionIndex} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQuestion(question.id, { correctAnswer: optionIndex })}
                        className={cn(
                          "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors",
                          question.correctAnswer === optionIndex
                            ? "border-primary bg-primary"
                            : "border-muted-foreground/30 hover:border-primary/50"
                        )}
                      >
                        {question.correctAnswer === optionIndex && (
                          <div className="w-2 h-2 rounded-full bg-primary-foreground" />
                        )}
                      </button>
                      <Input
                        value={option}
                        onChange={(e) => updateOption(question.id, optionIndex, e.target.value)}
                        placeholder={`Option ${optionIndex + 1}`}
                        className="flex-1"
                      />
                      {question.options.length > 2 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeOption(question.id, optionIndex)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addOption(question.id)}
                  className="mt-2"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Option
                </Button>
              </div>

              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Explanation <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <textarea
                  value={question.explanation || ""}
                  onChange={(e) => updateQuestion(question.id, { explanation: e.target.value || undefined })}
                  placeholder="Explain why this answer is correct..."
                  rows={2}
                  className={cn(
                    "flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm",
                    "placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                    "disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                  )}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Button onClick={addQuestion} variant="outline" className="w-full">
        <Plus className="h-4 w-4 mr-2" />
        Add Question
      </Button>
    </div>
  );
}

export type { QuizData, QuizQuestion };
