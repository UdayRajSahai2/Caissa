import { afterEach, describe, expect, it, vi } from "vitest";
import { isThisSite } from "@/lib/site";

describe("isThisSite", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts only the public address, not the inner one behind a proxy", () => {
    vi.stubEnv("NEXTAUTH_URL", "https://caissa.example.com/");
    expect(isThisSite("https://caissa.example.com")).toBe(true);
    for (const origin of [null, "null", "http://caissa.example.com", "http://localhost:3000", "https://evil.example"]) {
      expect(isThisSite(origin)).toBe(false);
    }
  });
});
