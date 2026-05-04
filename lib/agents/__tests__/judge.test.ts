import { describe, it, expect, vi, beforeEach } from "vitest";
import { judge, parseJudgeResponse } from "@/lib/agents/judge";
import { userPersona, candidatePersonas } from "@/lib/personas/seed";
import type { Transcript } from "@/lib/types";

const fakeJSON = JSON.stringify({
  chemistry: 78,
  chemistryReason: "they riffed naturally on the rivers thing without trying.",
  mutualInterest: 71,
  mutualInterestReason: "Maya's agent flagged that Edoardo can sit in silence — rare for her.",
});

vi.mock("@/lib/anthropic", () => ({
  SONNET: "test-sonnet",
  OPUS: "test-opus",
  anthropic: () => ({
    messages: {
      create: vi.fn(async () => ({ content: [{ type: "text", text: fakeJSON }] })),
    },
  }),
}));

const transcript: Transcript = {
  messages: [
    { from: "A", text: "you ever just hate brunch crowds" },
    { from: "B", text: "violently. east river path on a sunday is the better answer" },
  ],
  durationSimMinutes: 9,
};

describe("parseJudgeResponse", () => {
  it("parses valid JSON into Scores", () => {
    const scores = parseJudgeResponse(fakeJSON);
    expect(scores.chemistry).toBe(78);
    expect(scores.mutualInterest).toBe(71);
  });

  it("clamps scores to 0..100", () => {
    const scores = parseJudgeResponse(JSON.stringify({
      chemistry: 130, chemistryReason: "x", mutualInterest: -10, mutualInterestReason: "y",
    }));
    expect(scores.chemistry).toBe(100);
    expect(scores.mutualInterest).toBe(0);
  });

  it("throws on missing fields", () => {
    expect(() => parseJudgeResponse("{}")).toThrow();
  });

  it("strips fenced code blocks if the model wraps the JSON", () => {
    const wrapped = "```json\n" + fakeJSON + "\n```";
    const scores = parseJudgeResponse(wrapped);
    expect(scores.chemistry).toBe(78);
  });
});

describe("judge", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns parsed scores from the model", async () => {
    const scores = await judge(transcript, userPersona, candidatePersonas[0]);
    expect(scores.chemistry).toBe(78);
    expect(scores.mutualInterestReason).toContain("Maya");
  });
});
