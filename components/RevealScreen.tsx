"use client";
import type { RoundResult } from "@/lib/types";
import WeeklyStatsMock from "@/components/WeeklyStatsMock";

type Props = {
  results: RoundResult[];
  onSelect: (r: RoundResult) => void;
  onRerun: () => void;
  rerunRunning: boolean;
};

function rankDelta(currentRank: number, previousRank?: number): { label: string; tone: "new" | "up" | "down" } | null {
  if (previousRank === undefined) return { label: "new", tone: "new" };
  if (previousRank === currentRank) return null;
  const diff = previousRank - currentRank;
  return diff > 0
    ? { label: `↑ from #${previousRank}`, tone: "up" }
    : { label: `↓ from #${previousRank}`, tone: "down" };
}

export default function RevealScreen({ results, onSelect, onRerun, rerunRunning }: Props) {
  return (
    <div className="space-y-5 animate-fade-in">
      <WeeklyStatsMock />

      <div className="space-y-3">
        {results.map((r, i) => {
          const delta = rankDelta(i + 1, r.previousRank);
          return (
            <button
              key={r.candidate.id}
              onClick={() => onSelect(r)}
              className="w-full text-left bg-card border border-border rounded-xl p-5 hover:border-paper/25 hover:bg-card/80 active:scale-[0.995] transition-all group shadow-lg shadow-black/20"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-3 mb-1.5 flex-wrap">
                    <span className="text-2xl font-semibold tracking-tight text-paper/40">#{i + 1}</span>
                    <span className="text-xl font-semibold tracking-tight">{r.candidate.name}</span>
                    {delta && (
                      <span
                        className={`text-[10px] uppercase tracking-[0.12em] font-medium px-2 py-0.5 rounded ${
                          delta.tone === "new"
                            ? "text-accent bg-accent/10 ring-1 ring-accent/30"
                            : delta.tone === "up"
                            ? "text-emerald-400 bg-emerald-500/10"
                            : "text-paper/55 bg-paper/5"
                        }`}
                      >
                        {delta.label}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-paper/70 leading-relaxed">{r.candidate.oneLiner}</p>
                </div>
                <div className="flex gap-5 shrink-0">
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-[0.12em] text-muted font-medium">chem</div>
                    <div className="text-2xl font-semibold tabular-nums tracking-tight">{r.scores.chemistry}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-[0.12em] text-accent font-medium">mutual</div>
                    <div className="text-2xl font-semibold tabular-nums tracking-tight text-accent">{r.scores.mutualInterest}</div>
                  </div>
                </div>
              </div>
              <p className="text-xs text-paper/55 mt-3 italic leading-relaxed border-l-2 border-border pl-3 group-hover:border-paper/20 transition-colors">
                {r.scores.mutualInterestReason}
              </p>
            </button>
          );
        })}
      </div>

      <button
        onClick={onRerun}
        disabled={rerunRunning}
        className="w-full bg-card/60 border border-border border-dashed rounded-xl py-3.5 text-sm text-paper/60 hover:bg-card hover:text-paper/80 hover:border-paper/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        {rerunRunning ? "running another round…" : "↻ run another round with your updated persona"}
      </button>
    </div>
  );
}
