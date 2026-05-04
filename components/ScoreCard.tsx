import type { Scores } from "@/lib/types";

type Props = { scores: Scores; candidateName: string; userName: string };

function Bar({ value, label, accent }: { value: number; label: string; accent: boolean }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-[10px] uppercase tracking-[0.12em] text-muted font-medium">{label}</span>
        <span className={`text-3xl font-semibold tabular-nums tracking-tight ${accent ? "text-accent" : "text-paper"}`}>
          {value}
        </span>
      </div>
      <div className="h-1.5 bg-ink/80 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${accent ? "bg-accent" : "bg-paper"} transition-all duration-1000 ease-out`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export default function ScoreCard({ scores, candidateName, userName }: Props) {
  return (
    <div className="space-y-5">
      <div>
        <Bar value={scores.chemistry} label="chemistry" accent={false} />
        <p className="text-sm text-paper/70 mt-2.5 leading-relaxed">
          {scores.chemistryReason}
        </p>
      </div>
      <div>
        <Bar value={scores.mutualInterest} label={`would ${candidateName} want ${userName} back`} accent={true} />
        <p className="text-sm text-paper/70 mt-2.5 leading-relaxed">
          {scores.mutualInterestReason}
        </p>
      </div>
    </div>
  );
}
