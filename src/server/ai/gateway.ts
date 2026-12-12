import OpenAI from "openai";
import type { ActivitySummary, StoryBeat } from "@shared/recap";

const beatSchema = {
  type: "object",
  additionalProperties: false,
  required: ["headline", "narrative", "beats"],
  properties: {
    headline: { type: "string" },
    narrative: { type: "string" },
    beats: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["chapter", "title", "body"],
        properties: {
          chapter: { type: "string" },
          title: { type: "string" },
          body: { type: "string" },
        },
      },
    },
  },
} as const;

export interface StoryResult {
  headline: string | null;
  narrative: string | null;
  beats: StoryBeat[];
}

export interface StoryFacts {
  login: string;
  year: number;
  summary: ActivitySummary;
  evidence: string[];
}

export function isGatewayConfigured(): boolean {
  return typeof process.env.OPENAI_BASE_URL === "string" && process.env.OPENAI_BASE_URL.length > 0;
}

/**
 * Generate a schema-validated story from deterministic facts only.
 * Returns null on any failure so the caller can use the safe fallback.
 */
export async function generateStory(facts: StoryFacts): Promise<StoryResult | null> {
  if (!isGatewayConfigured()) return null;
  try {
    const client = new OpenAI();
    const response = await client.responses.create({
      model: process.env.AI_MODEL ?? "gpt-5-mini",
      input: [
        {
          role: "system",
          content:
            "You are Shiplight's narrator. Use ONLY the supplied facts. Never calculate, invent, or alter statistics. Keep every chapter grounded and human.",
        },
        {
          role: "user",
          content: JSON.stringify({
            login: facts.login,
            year: facts.year,
            summary: facts.summary,
            evidence: facts.evidence.slice(0, 20),
          }),
        },
      ],
      text: {
        format: { type: "json_schema", name: "shiplight_story", strict: true, schema: beatSchema },
      },
      reasoning: { effort: "none" },
    });
    const raw = response.output_text?.trim();
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as {
      headline?: unknown;
      narrative?: unknown;
      beats?: Array<{ chapter?: unknown; title?: unknown; body?: unknown }>;
    };
    if (
      typeof value.headline !== "string" ||
      typeof value.narrative !== "string" ||
      !Array.isArray(value.beats)
    ) {
      return null;
    }
    const beats: StoryBeat[] = [];
    for (const beat of value.beats) {
      if (
        typeof beat.chapter === "string" &&
        typeof beat.title === "string" &&
        typeof beat.body === "string"
      ) {
        beats.push({ chapter: beat.chapter, title: beat.title, body: beat.body, facts: {} });
      }
    }
    if (beats.length === 0) return null;
    return { headline: value.headline, narrative: value.narrative, beats };
  } catch {
    return null;
  }
}
