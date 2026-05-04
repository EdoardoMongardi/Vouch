"use client";
import { useEffect, useState } from "react";
import type { Persona, RoundResult } from "@/lib/types";
import { userPersona as seedUser } from "@/lib/personas/seed";
import { loadPersona, savePersona, loadLastRound, saveLastRound } from "@/lib/store";
import TrainPanel from "@/components/TrainPanel";
import RevealScreen from "@/components/RevealScreen";
import TranscriptModal from "@/components/TranscriptModal";
import WhyIPickedDialog from "@/components/WhyIPickedDialog";
import BroNotificationMock from "@/components/BroNotificationMock";

export default function Home() {
  const [persona, setPersona] = useState<Persona>(seedUser);
  const [results, setResults] = useState<RoundResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const [opened, setOpened] = useState<RoundResult | null>(null);
  const [pickingName, setPickingName] = useState<string | null>(null);
  const [pickReply, setPickReply] = useState<string | null>(null);

  useEffect(() => {
    setPersona(loadPersona(seedUser));
    setResults(loadLastRound());
  }, []);

  async function runVouch() {
    setRunning(true);
    try {
      const previousRanking = results?.map((r) => r.candidate.id);
      const res = await fetch("/api/run-vouch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona, previousRanking }),
      });
      if (!res.ok) {
        console.error("run-vouch failed:", res.status, await res.text());
        return;
      }
      const data = await res.json();
      if (Array.isArray(data?.topThree)) {
        setResults(data.topThree);
        saveLastRound(data.topThree);
      }
    } catch (err) {
      console.error("run-vouch threw:", err);
    } finally {
      setRunning(false);
    }
  }

  async function submitPick(why: string) {
    if (!pickingName) return;
    try {
      const res = await fetch("/api/pick", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona, pickedCandidateName: pickingName, whyAnswer: why }),
      });
      if (!res.ok) {
        console.error("pick failed:", res.status, await res.text());
        setPickReply("hm — couldn't tell your Vouch this time. try again?");
        return;
      }
      const data = await res.json();
      if (data.persona) {
        setPersona(data.persona);
        savePersona(data.persona);
      }
      setPickReply(data.reply ?? null);
    } catch (err) {
      console.error("pick threw:", err);
      setPickReply("hm — couldn't tell your Vouch this time. try again?");
    } finally {
      setPickingName(null);
      setOpened(null);
      setTimeout(() => setPickReply(null), 4500);
    }
  }

  return (
    <main className="h-screen flex flex-col p-4 sm:p-6 max-w-[1400px] mx-auto">
      <header className="flex-shrink-0 flex items-start justify-between mb-5 gap-4">
        <div className="min-w-0">
          <div className="flex items-baseline gap-3">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-br from-paper to-paper/60 bg-clip-text text-transparent">
              Vouch
            </h1>
            <span className="text-[10px] uppercase tracking-[0.18em] text-accent/80 font-medium hidden sm:inline">
              v1 · demo
            </span>
          </div>
          <p className="text-sm text-muted mt-1">your agent goes out into the world for you.</p>
        </div>
        <div className="hidden md:block w-full max-w-sm">
          <BroNotificationMock />
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-5">
        <TrainPanel
          persona={persona}
          setPersona={setPersona}
          onSendVouchOut={runVouch}
          vouchRunning={running}
        />

        <div className="min-h-0 overflow-y-auto pr-1 -mr-1">
          {results ? (
            <RevealScreen
              results={results}
              onSelect={setOpened}
              onRerun={runVouch}
              rerunRunning={running}
            />
          ) : (
            <div className="bg-card border border-border border-dashed rounded-2xl p-8 h-full flex items-center justify-center shadow-2xl shadow-black/40">
              <div className="text-center max-w-sm space-y-3">
                <div className="text-3xl mb-2 opacity-60">○</div>
                <p className="text-paper/85 font-medium">your Vouch hasn't gone out yet.</p>
                <p className="text-sm text-muted leading-relaxed">
                  train it on the left — tell it one thing about today. when you're ready, hit
                  <span className="text-accent font-medium"> send my Vouch out </span>
                  and it'll meet 5 candidates this round.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {opened && (
        <TranscriptModal
          result={opened}
          userName={persona.name}
          onClose={() => setOpened(null)}
          onPick={(name) => setPickingName(name)}
        />
      )}

      {pickingName && (
        <WhyIPickedDialog
          candidateName={pickingName}
          onSubmit={submitPick}
          onCancel={() => setPickingName(null)}
        />
      )}

      {pickReply && (
        <div className="fixed bottom-6 right-6 bg-card border border-accent/40 rounded-xl p-4 max-w-sm z-40 shadow-2xl shadow-accent/20 animate-slide-up">
          <div className="text-[10px] uppercase tracking-[0.12em] text-accent mb-1.5 font-medium">
            your Vouch
          </div>
          <p className="text-sm text-paper leading-relaxed">{pickReply}</p>
        </div>
      )}
    </main>
  );
}
