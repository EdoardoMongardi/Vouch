import { describe, it, expect, vi, beforeEach } from "vitest";
import { runConversation } from "@/lib/agents/conversation";
import { userPersona, candidatePersonas } from "@/lib/personas/seed";

vi.mock("@/lib/anthropic", () => ({
  SONNET: "test-sonnet",
  OPUS: "test-opus",
  anthropic: () => ({
    messages: {
      create: vi.fn(async () => ({
        content: [{ type: "text", text: "hey, what got you out of the house today?" }],
      })),
    },
  }),
}));

describe("runConversation", () => {
  beforeEach(() => vi.clearAllMocks());

  it("produces a transcript with the requested number of turns", async () => {
    const transcript = await runConversation(userPersona, candidatePersonas[0], 6);
    expect(transcript.messages).toHaveLength(6);
  });

  it("alternates senders starting with A", async () => {
    const transcript = await runConversation(userPersona, candidatePersonas[0], 4);
    expect(transcript.messages.map((m) => m.from)).toEqual(["A", "B", "A", "B"]);
  });

  it("attaches a plausible duration estimate", async () => {
    const transcript = await runConversation(userPersona, candidatePersonas[0], 6);
    expect(transcript.durationSimMinutes).toBeGreaterThan(0);
  });
});
