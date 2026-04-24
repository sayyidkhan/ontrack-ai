import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { loadConfig } from "./loader";
import { defaultConfig } from "./ontrack.config";

describe("loadConfig", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns defaults when no overrides or env vars present", () => {
    const cfg = loadConfig();
    expect(cfg).toEqual(defaultConfig);
    expect(cfg.llm.model).toBe("claude-sonnet-4-5");
    expect(cfg.llm.mode).toBe("mock");
  });

  it("ANTROPHIC_MODEL env overrides llm.model", () => {
    vi.stubEnv("ANTROPHIC_MODEL", "claude-opus-4-7");
    const cfg = loadConfig();
    expect(cfg.llm.model).toBe("claude-opus-4-7");
  });

  it("ONTRACK_LLM_MODE env overrides llm.mode when valid", () => {
    vi.stubEnv("ONTRACK_LLM_MODE", "live");
    const cfg = loadConfig();
    expect(cfg.llm.mode).toBe("live");
  });

  it("ignores ONTRACK_LLM_MODE when value is invalid", () => {
    vi.stubEnv("ONTRACK_LLM_MODE", "garbage");
    const cfg = loadConfig();
    expect(cfg.llm.mode).toBe("mock");
  });

  it("merges shallow overrides over defaults", () => {
    const cfg = loadConfig({
      timeline: {
        hoursPerDay: 8,
        workdaysPerWeek: 5,
        velocitySmoothingDays: 3,
      },
    });
    expect(cfg.timeline.hoursPerDay).toBe(8);
    expect(cfg.snapshot.dir).toBe(defaultConfig.snapshot.dir);
  });

  it("throws when override produces an invalid config", () => {
    expect(() =>
      loadConfig({
        llm: {
          model: "x",
          maxTokensPerCall: -1,
          temperature: 0,
          mode: "mock",
        },
      }),
    ).toThrow();
  });

  it("env var takes precedence over override for llm.model", () => {
    vi.stubEnv("ANTROPHIC_MODEL", "from-env");
    const cfg = loadConfig({
      llm: {
        model: "from-override",
        maxTokensPerCall: 1500,
        temperature: 0,
        mode: "mock",
      },
    });
    expect(cfg.llm.model).toBe("from-env");
  });
});
