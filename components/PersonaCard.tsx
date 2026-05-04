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
        setTimeout(() => setHighlight(null), 2200);
        break;
      }
    }
    setPrevSnapshot(persona);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [persona]);

  return (
    <div className="bg-card border border-border rounded-2xl p-6 h-full overflow-y-auto">
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="text-xl font-semibold">{persona.name}</h2>
        <span className="text-xs text-muted">your Vouch's notes on you</span>
      </div>
      <p className="text-sm text-paper/80 mb-6 leading-relaxed">{persona.oneLiner}</p>

      {LIST_FIELDS.map((f) => {
        const items = persona[f] as string[];
        if (!items.length) return null;
        return (
          <div key={String(f)} className="mb-5">
            <div className="text-xs uppercase tracking-wider text-muted mb-2">
              {FIELD_LABELS[String(f)]}
            </div>
            <ul className="space-y-1.5">
              {items.map((item) => {
                const isNew = highlight === `${String(f)}::${item}`;
                return (
                  <li
                    key={item}
                    className={`text-sm transition-all duration-700 ${
                      isNew
                        ? "text-accent bg-accent/10 px-2 py-1 -mx-2 rounded scale-[1.02]"
                        : "text-paper/90"
                    }`}
                  >
                    {isNew && <span className="text-accent mr-2">+</span>}
                    {item}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
