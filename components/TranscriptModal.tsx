"use client";
import { useEffect, useState } from "react";
import type { RoundResult } from "@/lib/types";
import ScoreCard from "@/components/ScoreCard";

type Props = {
  result: RoundResult | null;
  userName: string;
  onClose: () => void;
  onPick: (name: string) => void;
};

export default function TranscriptModal({ result, userName, onClose, onPick }: Props) {
  const [revealed, setRevealed] = useState(0);

  useEffect(() => {
    if (!result) {
      setRevealed(0);
      return;
    }
    setRevealed(0);
    const interval = setInterval(() => {
      setRevealed((r) => {
        if (r >= result.transcript.messages.length) {
          clearInterval(interval);
          return r;
        }
        return r + 1;
      });
    }, 850);
    return () => clearInterval(interval);
  }, [result]);

  if (!result) return null;

  return (
    <div className="fixed inset-0 z-50 bg-ink/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-border flex items-baseline justify-between">
          <div>
            <h2 className="font-semibold">{userName}'s Vouch met {result.candidate.name}'s Vouch</h2>
            <p className="text-xs text-muted">
              {result.transcript.durationSimMinutes} simulated minutes ·{" "}
              {result.candidate.oneLiner}
            </p>
          </div>
          <button onClick={onClose} className="text-muted hover:text-paper">
            close
          </button>
        </div>

        <div className="px-6 py-5 space-y-3">
          {result.transcript.messages.slice(0, revealed).map((m, i) => (
            <div key={i} className={`flex ${m.from === "A" ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[80%]">
                <div className="text-xs text-muted mb-1 px-1">
                  {m.from === "A" ? `${userName}'s Vouch` : `${result.candidate.name}'s Vouch`}
                </div>
                <div
                  className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    m.from === "A" ? "bg-paper text-ink" : "bg-ink border border-border text-paper"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            </div>
          ))}
        </div>

        {revealed >= result.transcript.messages.length && (
          <>
            <div className="px-6 py-5 border-t border-border">
              <ScoreCard scores={result.scores} candidateName={result.candidate.name} userName={userName} />
            </div>
            <div className="px-6 py-4 border-t border-border flex justify-end">
              <button
                onClick={() => onPick(result.candidate.name)}
                className="bg-accent text-ink px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-accent/90"
              >
                pick {result.candidate.name}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
