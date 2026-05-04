"use client";
import type { Persona, RoundResult } from "@/lib/types";

const KEY_PERSONA = "vouch:persona";
const KEY_LAST_ROUND = "vouch:lastRound";

export function loadPersona(fallback: Persona): Persona {
  if (typeof window === "undefined") return fallback;
  const raw = window.localStorage.getItem(KEY_PERSONA);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as Persona;
  } catch {
    return fallback;
  }
}

export function savePersona(p: Persona): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY_PERSONA, JSON.stringify(p));
}

export function loadLastRound(): RoundResult[] | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(KEY_LAST_ROUND);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as RoundResult[];
  } catch {
    return null;
  }
}

export function saveLastRound(rs: RoundResult[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY_LAST_ROUND, JSON.stringify(rs));
}

export function resetAll(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY_PERSONA);
  window.localStorage.removeItem(KEY_LAST_ROUND);
}
