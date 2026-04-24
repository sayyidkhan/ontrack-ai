import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { getAnthropicKey } from "./index";

describe("getAnthropicKey", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns the key when ANTROPHIC_API_KEY is set", () => {
    vi.stubEnv("ANTROPHIC_API_KEY", "sk-test-123");
    expect(getAnthropicKey()).toBe("sk-test-123");
  });

  it("throws when ANTROPHIC_API_KEY is missing", () => {
    vi.stubEnv("ANTROPHIC_API_KEY", "");
    expect(() => getAnthropicKey()).toThrow(/ANTROPHIC_API_KEY/);
  });

  it("throws when ANTROPHIC_API_KEY is whitespace-only", () => {
    vi.stubEnv("ANTROPHIC_API_KEY", "   ");
    expect(() => getAnthropicKey()).toThrow(/ANTROPHIC_API_KEY/);
  });
});
