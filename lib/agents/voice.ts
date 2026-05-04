export const PROGRESS_LINES = [
  "spinning up your Vouch…",
  "scanning the pool — most aren't worth your time",
  "Maya looks promising. let me actually talk to her",
  "Sasha's agent is being careful with me — interesting",
  "Ren just made a Brahms joke. either great or unforgivable",
  "scoring everything. the math is kinder than I am",
];

export function pickProgressLine(i: number): string {
  return PROGRESS_LINES[i % PROGRESS_LINES.length];
}
