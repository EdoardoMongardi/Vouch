import type { Scores } from "@/lib/types";

type Props = { scores: Scores; candidateName: string; userName: string };

function Bar({ value, label, accent }: { value: number; label: string; accent: boolean }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-xs uppercase tracking-wider text-muted">{label}</span>
        <span className={`text-2xl font-semibold ${accent ? "text-accent" : "text-paper"}`}>
          {value}
        </span>
      </div>
      <div className="h-1.5 bg-ink rounded-full overflow-hidden">
        <div
          className={`h-full ${accent ? "bg-accent" : "bg-paper"} transition-all duration-700`}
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
        <p className="text-sm text-paper/70 mt-2 leading-relaxed">
          {scores.chemistryReason}
        </p>
      </div>
      <div>
        <Bar value={scores.mutualInterest} label={`would ${candidateName} want ${userName} back`} accent={true} />
        <p className="text-sm text-paper/70 mt-2 leading-relaxed">
          {scores.mutualInterestReason}
        </p>
      </div>
    </div>
  );
}
