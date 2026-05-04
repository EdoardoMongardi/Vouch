"use client";
import { useEffect, useState } from "react";
import type { Persona } from "@/lib/types";

type Props = { persona: Persona };

const LIST_FIELDS: (keyof Persona)[] = ["values", "greenFlags", "redFlags", "voiceNotes", "pastFailures"];
const FIELD_LABELS: Record<string, string> = {
  values: "values",
  greenFlags: "drawn to",
  redFlags: "turn-offs",
  voiceNotes: "voice",
  pastFailures: "past failures",
};

export default function PersonaCard({ persona }: Props) {
  const [highlight, setHighlight] = useState<string | null>(null);
  const [prevSnapshot, setPrevSnapshot] = useState(persona);

  useEffect(() => {
    for (const f of LIST_FIELDS) {
      const prev = prevSnapshot[f] as string[];
      const curr = persona[f] as string[];
      const added = curr.find((x) => !prev.includes(x));
      if (added) {
        setHighlight(`${String(f)}::${added}`);
        setTimeout(() => setHighlight(null), 2400);
        break;
      }
    }
    setPrevSnapshot(persona);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persona]);

  const freshTrainingNotes = persona.rawTrainingLog.slice(-3);

  return (
    <div className="bg-card border border-border rounded-2xl p-6 h-full overflow-y-auto shadow-2xl shadow-black/40">
      <div className="flex items-baseline justify-between mb-1">
        <h2 className="text-xl font-semibold tracking-tight">{persona.name}</h2>
        <span className="text-[10px] uppercase tracking-wider text-muted">your Vouch's notes</span>
      </div>
      <p className="text-sm text-paper/75 mb-6 leading-relaxed">{persona.oneLiner}</p>

      {LIST_FIELDS.map((f) => {
        const items = persona[f] as string[];
        if (!items.length) return null;
        return (
          <div key={String(f)} className="mb-5">
            <div className="text-[10px] uppercase tracking-[0.12em] text-muted mb-2 font-medium">
              {FIELD_LABELS[String(f)]}
            </div>
            <ul className="space-y-1">
              {items.map((item) => {
                const isNew = highlight === `${String(f)}::${item}`;
                return (
                  <li
                    key={item}
                    className={`text-sm transition-all duration-700 rounded-md ${
                      isNew
                        ? "text-accent bg-accent/10 px-2.5 py-1.5 -mx-2.5 ring-1 ring-accent/30"
                        : "text-paper/85 px-0 py-0.5"
                    }`}
                  >
                    {isNew && <span className="text-accent mr-1.5 font-semibold">+</span>}
                    {item}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      {freshTrainingNotes.length > 0 && (
        <div className="mt-6 pt-5 border-t border-border">
          <div className="text-[10px] uppercase tracking-[0.12em] text-accent mb-2 font-medium">
            fresh — top of mind
          </div>
          <ul className="space-y-2">
            {freshTrainingNotes.map((s, i) => (
              <li key={`${i}-${s.slice(0, 24)}`} className="text-xs text-paper/65 italic leading-relaxed border-l-2 border-accent/30 pl-3">
                "{s}"
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
