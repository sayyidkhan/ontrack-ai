import {
  OntrackConfigSchema,
  defaultConfig,
  type OntrackConfig,
} from "./ontrack.config";

export function loadConfig(overrides?: Partial<OntrackConfig>): OntrackConfig {
  const envModel = process.env.ANTROPHIC_MODEL;
  const envMode = process.env.ONTRACK_LLM_MODE;
  const merged: OntrackConfig = {
    ...defaultConfig,
    ...overrides,
    llm: {
      ...defaultConfig.llm,
      ...(overrides?.llm ?? {}),
      ...(envModel ? { model: envModel } : {}),
      ...(envMode === "mock" || envMode === "live" ? { mode: envMode } : {}),
    },
  };
  return OntrackConfigSchema.parse(merged);
}
