import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { question, Submission } from "@/types";
import type { Dispatch, SetStateAction } from "react";
import { Label } from "@/components/ui/label";
import { CheckCircle2, XCircle } from "lucide-react";

const ExamRadio = ({
  question: q,
  setAnswers,
  submission,
  answers,
}: {
  question: question;
  submission: Submission | null;
  setAnswers: Dispatch<SetStateAction<Record<string, string>>>;
  answers: Record<string, string>;
}) => {
  // 1. Get the student's answer for this specific question (if submitted)
  const studentAnswer = submission?.answers.find(
    (a: { questionId: string; answer: string }) => a.questionId === q._id,
  )?.answer;

  return (
    <RadioGroup
      onValueChange={(val) => {
        if (submission) return;
        setAnswers((prev) => ({ ...prev, [q._id]: val }));
      }}
      // If submitted, show what the student picked. If not, show current selection state.
      value={submission ? studentAnswer : answers[q._id]}
      disabled={!!submission}
    >
      {q.options.map((opt: string, i: number) => {
        // 2. Logic Variables per Option
        const isThisOptionCorrect = opt === q.correctAnswer;
        const isThisOptionSelected = opt === studentAnswer;

        // 3. Determine Styles based on Logic
        let containerStyle =
          "flex items-start space-x-3 p-4 rounded-lg border transition-all cursor-pointer ";
        let badgeText = "";
        let badgeColor = "";

        if (submission) {
          if (isThisOptionCorrect) {
            // CASE: This is the correct answer (Green)
            containerStyle +=
              "bg-green-50 border-green-500 text-green-700 dark:bg-green-900/20";

            if (isThisOptionSelected) {
              badgeText = "(Your Correct Answer)";
              badgeColor = "text-green-700 font-bold";
            } else {
              badgeText = "(Correct Answer)";
              badgeColor = "text-green-600 font-semibold";
            }
          } else if (isThisOptionSelected && !isThisOptionCorrect) {
            // CASE: Student picked this, but it is WRONG (Red)
            containerStyle +=
              "bg-red-50 border-red-500 text-red-700 dark:bg-red-900/20";
            badgeText = "(Your Wrong Choice)";
            badgeColor = "text-red-600 font-bold";
          } else {
            // CASE: Irrelevant option (Dimmed)
            containerStyle += "border-transparent opacity-50";
          }
        } else {
          // Normal state (Taking exam)
          containerStyle +=
            answers[q._id] === opt
              ? "border-primary bg-primary/5 ring-1 ring-primary/20"
              : "border-zinc-200 dark:border-zinc-800 hover:border-primary/50 hover:bg-zinc-50 dark:hover:bg-zinc-800/50";
        }

        return (
          <div key={i} className={containerStyle}>
            <RadioGroupItem
              value={opt}
              id={`${q._id}-${i}`}
              className={
                "mt-0.5 " + (submission && isThisOptionCorrect
                  ? "text-green-600 border-green-600"
                  : "")
              }
            />

            <Label
              htmlFor={`${q._id}-${i}`}
              className="cursor-pointer w-full font-medium text-sm leading-none flex flex-col gap-2 justify-center min-h-[1.25rem]"
            >
              <span className="text-base font-normal">{opt}</span>

              {/* 4. Result Badges */}
              {submission && badgeText && (
                <div
                  className={`flex items-center gap-1 text-xs ${badgeColor}`}
                >
                  {isThisOptionCorrect ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <XCircle className="w-3 h-3" />
                  )}
                  <span>{badgeText}</span>
                </div>
              )}
            </Label>
          </div>
        );
      })}
    </RadioGroup>
  );
};

export default ExamRadio;
