import { NextRequest, NextResponse } from "next/server";
import { anthropic, SONNET } from "@/lib/anthropic";
import { applyPersonaUpdate, parseTrainerResponse } from "@/lib/agents/trainer";
import type { Persona } from "@/lib/types";

export const runtime = "nodejs";

type Body = {
  persona: Persona;
  pickedCandidateName: string;
  whyAnswer: string;
};

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  if (!body?.persona || typeof body.pickedCandidateName !== "string" || typeof body.whyAnswer !== "string") {
    return NextResponse.json({ error: "missing persona, pickedCandidateName, or whyAnswer" }, { status: 400 });
  }

  const system = `You are ${body.persona.name}'s personal AI dating agent. They just picked ${body.pickedCandidateName} from this week's top 3 and gave you a one-line reason for the pick.

Your job: respond ONE short sentence acknowledging the pick, then emit ONE persona update reflecting what you learned. Do not emit an update if the reason is generic ("she's cute"); call them out and ask for more in that case.

Output format:
<short reply>
<UPDATE>{"field":"<values|greenFlags|redFlags|voiceNotes|pastFailures>","added":"<short phrase>","note":"<why>"}</UPDATE>`;

  const userMsg = `I picked ${body.pickedCandidateName}. What grabbed me: ${body.whyAnswer}`;

  const res = await anthropic().messages.create({
    model: SONNET,
    max_tokens: 250,
    system,
    messages: [{ role: "user", content: userMsg }],
  });

  const block = res.content[0];
  if (!block || block.type !== "text") {
    return NextResponse.json({ error: "no text block" }, { status: 500 });
  }

  const { reply, update } = parseTrainerResponse(block.text);
  const updatedPersona = update ? applyPersonaUpdate(body.persona, update) : body.persona;

  return NextResponse.json({ reply, update, persona: updatedPersona });
}
