import { describe, it, expect } from "vitest";
import { applyPersonaUpdate, parseTrainerResponse } from "@/lib/agents/trainer";
import { userPersona } from "@/lib/personas/seed";

describe("applyPersonaUpdate", () => {
  it("appends to a list-typed field without duplicating", () => {
    const updated = applyPersonaUpdate(userPersona, {
      field: "values",
      added: "respects quiet confidence",
      note: "added from training chat",
    });
    expect(updated.values).toContain("respects quiet confidence");
    const updatedAgain = applyPersonaUpdate(updated, {
      field: "values",
      added: "respects quiet confidence",
      note: "redundant",
    });
    expect(updatedAgain.values.filter((v) => v === "respects quiet confidence")).toHaveLength(1);
  });

  it("does not mutate the input persona", () => {
    const before = userPersona.values.length;
    applyPersonaUpdate(userPersona, { field: "values", added: "patience", note: "x" });
    expect(userPersona.values.length).toBe(before);
  });
});

describe("parseTrainerResponse", () => {
  it("separates conversational reply from persona update payload", () => {
    const raw = `noted. that's useful.

<UPDATE>{"field":"values","added":"respects quiet confidence","note":"from chat: she didn't try too hard"}</UPDATE>`;
    const parsed = parseTrainerResponse(raw);
    expect(parsed.reply).toBe("noted. that's useful.");
    expect(parsed.update?.field).toBe("values");
    expect(parsed.update?.added).toBe("respects quiet confidence");
  });

  it("returns null update when none was emitted", () => {
    const parsed = parseTrainerResponse("just a reply, no update.");
    expect(parsed.reply).toBe("just a reply, no update.");
    expect(parsed.update).toBeNull();
  });
});
