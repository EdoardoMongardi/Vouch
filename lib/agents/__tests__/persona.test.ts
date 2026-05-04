import { describe, it, expect } from "vitest";
import { buildPersonaSystemPrompt } from "@/lib/agents/persona";
import { userPersona } from "@/lib/personas/seed";

describe("buildPersonaSystemPrompt", () => {
  it("includes the persona name and one-liner", () => {
    const prompt = buildPersonaSystemPrompt(userPersona);
    expect(prompt).toContain("Edoardo");
    expect(prompt).toContain("NYU CS senior");
  });

  it("includes voice notes when present", () => {
    const prompt = buildPersonaSystemPrompt(userPersona);
    expect(prompt).toContain("understatement");
  });

  it("includes red flags so the persona avoids them", () => {
    const prompt = buildPersonaSystemPrompt(userPersona);
    expect(prompt).toContain("status obsession");
  });

  it("instructs the model to send a single short message at a time", () => {
    const prompt = buildPersonaSystemPrompt(userPersona);
    expect(prompt.toLowerCase()).toMatch(/one (short )?message/);
  });
});
