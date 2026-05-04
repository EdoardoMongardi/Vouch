import { NextRequest, NextResponse } from "next/server";
import { runConversation } from "@/lib/agents/conversation";
import { judge } from "@/lib/agents/judge";
import { candidatePersonas } from "@/lib/personas/seed";
import type { Persona, RoundResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

type Body = { persona: Persona; previousRanking?: string[] };

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;
  const userPersona = body.persona;

  const results = await Promise.all(
    candidatePersonas.map(async (cand) => {
      const transcript = await runConversation(userPersona, cand, 6);
      const scores = await judge(transcript, userPersona, cand);
      const composite = (scores.chemistry * scores.mutualInterest) / 100;
      return { candidate: cand, transcript, scores, composite };
    })
  );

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
