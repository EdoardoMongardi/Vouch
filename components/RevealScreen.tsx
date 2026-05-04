"use client";
import type { RoundResult } from "@/lib/types";
import WeeklyStatsMock from "@/components/WeeklyStatsMock";

type Props = {
  results: RoundResult[];
  onSelect: (r: RoundResult) => void;
  onRerun: () => void;
  rerunRunning: boolean;
};

function rankDelta(currentRank: number, previousRank?: number): string | null {
  if (previousRank === undefined) return "new";
  if (previousRank === currentRank) return null;
  const diff = previousRank - currentRank;
  return diff > 0 ? `↑ from #${previousRank}` : `↓ from #${previousRank}`;
}

export default function RevealScreen({ results, onSelect, onRerun, rerunRunning }: Props) {
  return (
    <div className="space-y-5">
      <WeeklyStatsMock />

      <div className="space-y-3">
        {results.map((r, i) => {
          const delta = rankDelta(i + 1, r.previousRank);
          return (
            <button
              key={r.candidate.id}
              onClick={() => onSelect(r)}
              className="w-full text-left bg-card border border-border rounded-xl p-5 hover:border-paper/30 transition-all"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-baseline gap-3 mb-1">
                    <span className="text-2xl font-semibold">#{i + 1}</span>
                    <span className="text-xl">{r.candidate.name}</span>
                    {delta && (
                      <span
                        className={`text-xs uppercase tracking-wider ${
                          delta === "new" ? "text-accent" : "text-paper/60"
                        }`}
                      >
                        {delta}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-paper/70">{r.candidate.oneLiner}</p>
                </div>
                <div className="flex gap-5 shrink-0">
                  <div className="text-right">
                    <div className="text-xs uppercase tracking-wider text-muted">chem</div>
                    <div className="text-2xl font-semibold">{r.scores.chemistry}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs uppercase tracking-wider text-accent">mutual</div>
                    <div className="text-2xl font-semibold text-accent">{r.scores.mutualInterest}</div>
                  </div>
                </div>
              </div>
              <p className="text-xs text-paper/60 mt-3 italic">{r.scores.mutualInterestReason}</p>
            </button>
          );
        })}
      </div>

      <button
        onClick={onRerun}
        disabled={rerunRunning}
        className="w-full bg-card border border-border rounded-xl py-3 text-sm text-paper/70 hover:bg-card/70 disabled:opacity-50"
      >
        {rerunRunning ? "running another round…" : "run another round (uses your updated persona)"}
      </button>
    </div>
  );
}
