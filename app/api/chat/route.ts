import { NextRequest, NextResponse } from "next/server";
import { anthropic, SONNET } from "@/lib/anthropic";
import { buildTrainerSystemPrompt } from "@/lib/agents/trainer";
import type { Persona } from "@/lib/types";

export const runtime = "nodejs";

type Body = {
  persona: Persona;
  history: { role: "user" | "assistant"; content: string }[];
  userMessage: string;
};

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Bad Request: invalid JSON" }, { status: 400 });
  }

  if (!body?.persona || typeof body.userMessage !== "string" || !Array.isArray(body.history)) {
    return NextResponse.json({ error: "Bad Request: missing persona, userMessage, or history" }, { status: 400 });
  }

  const messages = [
    ...body.history,
    { role: "user" as const, content: body.userMessage },
  ];

  const stream = await anthropic().messages.stream({
    model: SONNET,
    max_tokens: 400,
    system: buildTrainerSystemPrompt(body.persona),
    messages,
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        controller.close();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "stream error";
        controller.enqueue(encoder.encode(`\n[stream error: ${msg}]`));
        controller.close();
      }
    },
  });

  // bare Response (not NextResponse) — required for streaming bodies
  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
