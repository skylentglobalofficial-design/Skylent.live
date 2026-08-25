import { ApiError } from "../lib/api-error.js";

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
const DEPRECATED_GROQ_MODELS = new Set(["llama-3.3-70b-versatile"]);

export type GeneratedMcq = {
  prompt: string;
  options: string[];
  correctAnswer: string;
};

function parseJsonObject(content: string) {
  const withoutFence = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = withoutFence.indexOf("{");
  const end = withoutFence.lastIndexOf("}");
  if (start < 0 || end <= start) {
    throw ApiError.badRequest("Groq returned an invalid quiz response");
  }
  try {
    return JSON.parse(withoutFence.slice(start, end + 1)) as unknown;
  } catch {
    throw ApiError.badRequest("Groq returned invalid quiz JSON");
  }
}

function shuffle<T>(items: T[]) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function normalizeQuestions(value: unknown, expectedCount: number): GeneratedMcq[] {
  if (!value || typeof value !== "object") {
    throw ApiError.badRequest("Groq returned no quiz questions");
  }
  const rows = (value as { questions?: unknown }).questions;
  if (!Array.isArray(rows)) {
    throw ApiError.badRequest("Groq returned no quiz questions");
  }

  const questions = rows.slice(0, expectedCount).map((row) => {
    if (!row || typeof row !== "object") {
      throw ApiError.badRequest("Groq returned an invalid MCQ");
    }
    const source = row as Record<string, unknown>;
    const prompt = String(source.prompt || "").trim();
    const options = Array.isArray(source.options)
      ? source.options.map((option) => String(option || "").trim()).filter(Boolean)
      : [];
    const distinctOptions = new Set(options.map((option) => option.toLocaleLowerCase()));
    const rawCorrectAnswer = String(source.correctAnswer || "").trim();
    const matchingOption = options.find(
      (option) => option.toLocaleLowerCase() === rawCorrectAnswer.toLocaleLowerCase()
    );
    const answerIndex = /^[A-D]$/i.test(rawCorrectAnswer)
      ? rawCorrectAnswer.toUpperCase().charCodeAt(0) - "A".charCodeAt(0)
      : -1;
    const correctAnswer = matchingOption || options[answerIndex] || "";
    if (
      !prompt ||
      options.length !== 4 ||
      distinctOptions.size !== options.length ||
      !correctAnswer
    ) {
      throw ApiError.badRequest("Groq returned an MCQ without four valid options and an answer");
    }

    // Models often default to the first option as the answer. Shuffle after
    // validation so correct answers are distributed across all positions.
    return { prompt, options: shuffle(options), correctAnswer };
  });

  if (questions.length !== expectedCount) {
    throw ApiError.badRequest("Groq did not generate the requested number of questions");
  }
  return questions;
}

export async function generateMcqQuiz(input: {
  prompt: string;
  questionCount: number;
}) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw ApiError.badRequest("Groq quiz generation is not configured. Add GROQ_API_KEY to the backend environment.");
  }

  const configuredModel = process.env.GROQ_MODEL?.trim();
  const model =
    !configuredModel || DEPRECATED_GROQ_MODELS.has(configuredModel)
      ? DEFAULT_GROQ_MODEL
      : configuredModel;

  const response = await fetch(GROQ_CHAT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.35,
      max_completion_tokens: Math.min(8000, Math.max(1200, input.questionCount * 260)),
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You create accurate educational multiple-choice quizzes. Return only valid JSON with a questions array. Every question must have exactly four distinct options and correctAnswer must exactly match one option.",
        },
        {
          role: "user",
          content: JSON.stringify({
            task: "Generate a quiz for an online learning program.",
            topicOrContext: input.prompt.trim(),
            questionCount: input.questionCount,
            outputShape: {
              questions: [
                {
                  prompt: "Question text",
                  options: ["Option A", "Option B", "Option C", "Option D"],
                  correctAnswer: "Option A",
                },
              ],
            },
          }),
        },
      ],
    }),
  });

  const body = (await response.json().catch(() => null)) as {
    error?: { message?: string };
    choices?: Array<{ message?: { content?: string | null } }>;
  } | null;

  if (!response.ok) {
    throw ApiError.badRequest(body?.error?.message || `Groq request failed (${response.status})`);
  }

  const content = body?.choices?.[0]?.message?.content;
  if (!content) throw ApiError.badRequest("Groq returned an empty quiz response");
  return normalizeQuestions(parseJsonObject(content), input.questionCount);
}
