import { describe, expect, it } from "vitest";
import { nextStatuses, label, caseStatuses, formatDate } from "../lib/protection/labels";
import { flashFor, reasonFrom, failureMessages } from "../lib/protection/messages";

describe("reasonFrom", () => {
  it("maps known database messages, never echoing them", () => {
    expect(reasonFrom("22023", "Invalid status transition")).toBe("status");
    expect(reasonFrom("42501", "Demo mode required")).toBe("demo");
    expect(reasonFrom("22023", "Officer not eligible")).toBe("petugas");
  });
  it("falls back by SQLSTATE", () => {
    expect(reasonFrom("42501", "Not authorized")).toBe("tolak");
    expect(reasonFrom("22023", "anything")).toBe("tidak-valid");
    expect(reasonFrom("23505", undefined)).toBe("sudah-ada");
    expect(reasonFrom("XX000", "boom: secret detail")).toBe("gagal");
    expect(reasonFrom(undefined, undefined)).toBe("gagal");
  });
});

describe("flashFor", () => {
  it("accepts only known keys", () => {
    expect(flashFor("terkirim")?.tone).toBe("ok");
    expect(flashFor("tolak")?.tone).toBe("error");
    expect(flashFor("<script>")).toBeNull();
    expect(flashFor("constructor")).toBeNull();
    expect(flashFor(undefined)).toBeNull();
  });
  it("has Indonesian text for every failure", () => {
    for (const text of Object.values(failureMessages)) expect(text.length).toBeGreaterThan(10);
  });
});

describe("nextStatuses", () => {
  it("never offers intake or referral steps to case handlers", () => {
    for (const from of Object.keys(caseStatuses)) {
      const next = nextStatuses(from);
      expect(next).not.toContain("submitted");
      expect(next).not.toContain("received");
      expect(next).not.toContain("referred");
    }
  });
  it("lets only closed cases reopen", () => {
    expect(nextStatuses("closed")).toEqual(["reopened"]);
    expect(nextStatuses("unknown")).toEqual([]);
  });
  it("labels safely", () => {
    expect(label(caseStatuses, "closed")).toBe("Ditutup");
    expect(label(caseStatuses, "x")).toBe("Tidak diketahui");
    expect(formatDate("bukan tanggal")).toBe("");
  });
});
