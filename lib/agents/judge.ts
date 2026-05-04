import type { Persona, Scores, Transcript } from "@/lib/types";
import { anthropic, OPUS } from "@/lib/anthropic";

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export function parseJudgeResponse(raw: string): Scores {
  let s = raw.trim();
  // Strip fenced code blocks like ```json ... ```
  s = s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  const parsed = JSON.parse(s);
  if (
    typeof parsed.chemistry !== "number" ||
    typeof parsed.chemistryReason !== "string" ||
    typeof parsed.mutualInterest !== "number" ||
    typeof parsed.mutualInterestReason !== "string"
  ) {
    throw new Error("judge response missing required fields");
  }
  return {
    chemistry: clamp(parsed.chemistry),
    chemistryReason: parsed.chemistryReason,
    mutualInterest: clamp(parsed.mutualInterest),
    mutualInterestReason: parsed.mutualInterestReason,
  };
}

export async function judge(
  transcript: Transcript,
  a: Persona,
  b: Persona
): Promise<Scores> {
  const transcriptText = transcript.messages
    .map((m) => `${m.from === "A" ? a.name : b.name}: ${m.text}`)
    .join("\n");

  const system = `You are a careful, sceptical judge of dating-app first conversations. You score two things and JUSTIFY each with ONE specific sentence drawn from the transcript.

CHEMISTRY (0-100): how alive the conversation feels — pace, surprise, real curiosity, neither side performing.
MUTUAL INTEREST (0-100): the probability the OTHER person would also want to meet IRL. Look for: do they ask follow-ups? do they expose specifics? do they propose something concrete?

Output STRICT JSON ONLY, no prose, no markdown:
{"chemistry": <0-100>, "chemistryReason": "<one sentence, specific to a moment in this transcript>", "mutualInterest": <0-100>, "mutualInterestReason": "<one sentence, name the side and the cue>"}

NEVER use words like fascinating, wonderful, amazing, lovely. Be a judge, not a coach.`;

  const user = `Personas:
A = ${a.name}: ${a.oneLiner}. Values: ${a.values.join(", ")}.
B = ${b.name}: ${b.oneLiner}. Values: ${b.values.join(", ")}.

Transcript:
${transcriptText}

Score now.`;

  const res = await anthropic().messages.create({
    model: OPUS,
    max_tokens: 400,
    system,
    messages: [{ role: "user", content: user }],
  });
  const block = res.content[0];
  if (!block || block.type !== "text") throw new Error("no text block from judge");
  return parseJudgeResponse(block.text);
}
