import { NextRequest, NextResponse } from "next/server";
import type { GroqMode } from "../../../ai-client";

type Payload = {
  mode?: GroqMode;
  prompt?: string;
  context?: string;
  temperature?: number;
  maxTokens?: number;
};

function fallbackText(mode: GroqMode, prompt: string, context: string): string {
  if (mode === "task-draft") {
    return [
      "Launch absurdly detailed task decomposition",
      "",
      "Draft this task with three checkpoints: define outcome, execute first pass, and review against objective.",
      "",
      `Prompt seed: ${prompt || "No prompt"}`,
      `Context summary: ${context.slice(0, 220) || "No context provided."}`,
    ].join("\n");
  }
  if (mode === "task-rewrite") {
    return [
      "Rewritten task plan:",
      "1. Clarify the exact deliverable and acceptance criteria.",
      "2. Break execution into 20-40 minute blocks.",
      "3. Identify dependencies and schedule the first block today.",
      "",
      `Input: ${prompt || "No prompt"}`,
    ].join("\n");
  }
  if (mode === "productivity-brief") {
    return [
      "Daily brief:",
      "- Prioritize the top two high-impact tasks with looming deadlines.",
      "- Close one blocked item by resolving a dependency immediately.",
      "- Use one focused 25-minute session on the highest chaos contributor.",
      "",
      `Context digest: ${context.slice(0, 220) || "No context provided."}`,
    ].join("\n");
  }
  if (mode === "checkout-copy") {
    return [
      "Checkout recommendation:",
      "Bundle AI unlocks first, then analytics, then automation add-ons.",
      "All charges resolve to zero credits in this simulation environment.",
    ].join("\n");
  }
  return [
    "General copilot response:",
    "Use explicit outcomes, small checkpoints, and dependency-first sequencing.",
    `Prompt: ${prompt || "No prompt provided."}`,
  ].join("\n");
}

function systemPromptForMode(mode: GroqMode): string {
  if (mode === "task-draft") {
    return "You are a senior productivity operator. Create concise task drafts with practical execution details.";
  }
  if (mode === "task-rewrite") {
    return "You are a task optimization assistant. Rewrite tasks to be specific, actionable, and low ambiguity.";
  }
  if (mode === "productivity-brief") {
    return "You are a strategic daily planner. Summarize priorities with direct, tactical guidance.";
  }
  if (mode === "checkout-copy") {
    return "You are a playful product copywriter. Write compact checkout microcopy that feels premium.";
  }
  return "You are an effective assistant for overcomplicated task systems.";
}

function clampNumber(value: number | undefined, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value as number));
}

export async function POST(request: NextRequest) {
  let payload: Payload = {};
  try {
    payload = (await request.json()) as Payload;
  } catch {
    payload = {};
  }
  const mode: GroqMode = payload.mode ?? "general";
  const prompt = (payload.prompt ?? "").trim();
  const context = (payload.context ?? "").trim();
  const temperature = clampNumber(payload.temperature, 0, 1.5, 0.5);
  const maxTokens = clampNumber(payload.maxTokens, 80, 1200, 500);
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return NextResponse.json({
      ok: true,
      text: fallbackText(mode, prompt, context),
      source: "fallback",
      model: "offline-fallback",
      error: "GROQ_API_KEY is not set.",
    });
  }

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature,
        max_tokens: maxTokens,
        messages: [
          {
            role: "system",
            content: systemPromptForMode(mode),
          },
          {
            role: "user",
            content: [
              `Mode: ${mode}`,
              `Prompt: ${prompt || "No prompt provided."}`,
              context ? `Context:\n${context}` : "",
            ]
              .filter(Boolean)
              .join("\n\n"),
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json({
        ok: true,
        text: fallbackText(mode, prompt, context),
        source: "fallback",
        model: "offline-fallback",
        error: `Groq request failed with ${response.status}: ${errorText.slice(0, 240)}`,
      });
    }

    const data = (await response.json()) as {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return NextResponse.json({
        ok: true,
        text: fallbackText(mode, prompt, context),
        source: "fallback",
        model: "offline-fallback",
        error: "Groq returned no content.",
      });
    }

    return NextResponse.json({
      ok: true,
      text,
      source: "groq",
      model: data.model ?? "llama-3.3-70b-versatile",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown network error";
    return NextResponse.json({
      ok: true,
      text: fallbackText(mode, prompt, context),
      source: "fallback",
      model: "offline-fallback",
      error: message,
    });
  }
}
