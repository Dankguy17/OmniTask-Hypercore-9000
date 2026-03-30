export type GroqMode =
  | "general"
  | "task-draft"
  | "task-rewrite"
  | "productivity-brief"
  | "checkout-copy";

export interface GroqClientRequest {
  mode: GroqMode;
  prompt: string;
  context?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface GroqClientResponse {
  ok: boolean;
  text: string;
  source: "groq" | "fallback";
  model: string;
  error?: string;
}

export async function callGroqAssistant(input: GroqClientRequest): Promise<GroqClientResponse> {
  const response = await fetch("/api/ai/groq", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    return {
      ok: false,
      text: "AI request failed. Fallback mode recommended.",
      source: "fallback",
      model: "client-fallback",
      error: `HTTP ${response.status}`,
    };
  }
  const data = (await response.json()) as GroqClientResponse;
  return data;
}
