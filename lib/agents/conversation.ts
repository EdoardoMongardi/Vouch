import type { Persona, Transcript, Message } from "@/lib/types";
import { anthropic, SONNET } from "@/lib/anthropic";
import { buildPersonaSystemPrompt } from "@/lib/agents/persona";

async function speak(
  systemPrompt: string,
  history: { role: "user" | "assistant"; content: string }[]
): Promise<string> {
  const res = await anthropic().messages.create({
    model: SONNET,
    max_tokens: 200,
    system: systemPrompt,
    messages: history,
  });
  const block = res.content[0];
  if (!block || block.type !== "text") throw new Error("no text block in response");
  return block.text.trim();
}

export async function runConversation(
  a: Persona,
  b: Persona,
  turns: number
): Promise<Transcript> {
  const sysA = buildPersonaSystemPrompt(a);
  const sysB = buildPersonaSystemPrompt(b);
  const messages: Message[] = [];

  // A's history: A is the assistant; B's prior messages arrive as user messages.
  const aHist: { role: "user" | "assistant"; content: string }[] = [];
  const bHist: { role: "user" | "assistant"; content: string }[] = [];

  // A opens with a cold opener — give A a synthetic user message that prompts an opener.
  aHist.push({ role: "user", content: `You just matched. Open the conversation with one short text message.` });

  for (let i = 0; i < turns; i++) {
    if (i % 2 === 0) {
      const text = await speak(sysA, aHist);
      messages.push({ from: "A", text });
      aHist.push({ role: "assistant", content: text });
      bHist.push({ role: "user", content: text });
    } else {
      const text = await speak(sysB, bHist);
      messages.push({ from: "B", text });
      bHist.push({ role: "assistant", content: text });
      aHist.push({ role: "user", content: text });
    }
  }

  return { messages, durationSimMinutes: Math.round(turns * 1.5) };
}
