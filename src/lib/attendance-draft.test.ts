import { describe, expect, it } from "vitest";
import { markRemainingPresent, pendingEdits } from "./attendance-draft";

describe("markRemainingPresent", () => {
  it("fills only students without a status and never overwrites sakit/izin/alpa/haid", () => {
    const current = { a: "sakit", b: "izin", c: "alpa", d: "haid", e: "hadir" } as const;
    expect(markRemainingPresent(["a", "b", "c", "d", "e", "f", "g"], current)).toEqual({ f: "hadir", g: "hadir" });
  });
});

describe("pendingEdits", () => {
  it("drops edits that match what is already saved", () => {
    expect(pendingEdits({ a: "hadir", b: "sakit" }, { a: "hadir", b: "izin", c: "alpa" })).toEqual({ b: "izin", c: "alpa" });
  });
});
