export type Reality = "benign" | "suspicious";

export function isAnswerCautious(choice: "ok" | "check", reality: Reality) {
  if (reality === "benign") {
    return choice === "ok";
  }
  return choice === "check";
}

export function buildPatronQuestionsText(questions: string[]) {
  return questions.join("\n");
}
