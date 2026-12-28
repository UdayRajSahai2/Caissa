import { describe, expect, it } from "vitest";
import { fill } from "@/lib/fill";

describe("fill", () => {
  it("fills slots, separates thousands, and leaves unknown slots alone", () => {
    expect(fill("{name}: {xp} XP {other}", { name: "bob", xp: 1200 })).toBe("bob: 1,200 XP {other}");
  });

  it("picks the word that fits the number", () => {
    const template = "{count:blunder|blunders}";
    expect([0, 1, 1.5, 2].map((count) => fill(template, { count }))).toEqual([
      "0 blunders",
      "1 blunder",
      "1.5 blunders",
      "2 blunders",
    ]);
  });
});
