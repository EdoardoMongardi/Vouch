import { NextRequest, NextResponse } from "next/server";
import { runConversation } from "@/lib/agents/conversation";
import { judge } from "@/lib/agents/judge";
import { candidatePersonas } from "@/lib/personas/seed";
import type { Persona, RoundResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = { persona: Persona; previousRanking?: string[] };

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  if (!body?.persona) {
    return NextResponse.json({ error: "missing persona" }, { status: 400 });
  }

  const userPersona = body.persona;

  const settled = await Promise.allSettled(
    candidatePersonas.map(async (cand) => {
      const transcript = await runConversation(userPersona, cand, 6);
      const scores = await judge(transcript, userPersona, cand);
      const composite = (scores.chemistry * scores.mutualInterest) / 100;
      return { candidate: cand, transcript, scores, composite };
    })
  );

  const results = settled.flatMap((s) => {
    if (s.status === "fulfilled") return [s.value];
    console.error("run-vouch branch failed:", s.reason);
    return [];
  });

  if (results.length === 0) {
    return NextResponse.json({ error: "all branches failed" }, { status: 502 });
  }

  results.sort((a, b) => b.composite - a.composite);
  const topThree = results.slice(0, 3);

  // Attach previous-rank deltas if available
  const enriched: RoundResult[] = topThree.map((r) => {
    const previousRank = body.previousRanking?.indexOf(r.candidate.id);
    return {
      ...r,
      previousRank: previousRank !== undefined && previousRank >= 0 ? previousRank + 1 : undefined,
    };
  });

  return NextResponse.json({ topThree: enriched });
}
