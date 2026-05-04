export type Persona = {
  id: string;
  name: string;
  age: number;
  pronouns: string;
  oneLiner: string;
  values: string[];
  greenFlags: string[];
  redFlags: string[];
  voiceNotes: string[];
  pastFailures: string[];
  rawTrainingLog: string[];
};

export type Message = { from: "A" | "B"; text: string };
export type Transcript = { messages: Message[]; durationSimMinutes: number };

export type Scores = {
  chemistry: number;
  chemistryReason: string;
  mutualInterest: number;
  mutualInterestReason: string;
};

export type RoundResult = {
  candidate: Persona;
  transcript: Transcript;
  scores: Scores;
  composite: number;
  previousRank?: number;
};

export type PersonaUpdate = {
  field: keyof Persona;
  added?: string;
  note: string;
};
