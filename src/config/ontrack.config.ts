import { z } from "zod";

export const OntrackConfigSchema = z.object({
  llm: z.object({
    model: z.string(),
    maxTokensPerCall: z.number().int().positive(),
    temperature: z.number().min(0).max(2),
    mode: z.enum(["mock", "live"]),
  }),
  capture: z.object({
    gitMaxCommits: z.number().int().positive(),
    syntheticOverlayPath: z.string(),
  }),
  timeline: z.object({
    hoursPerDay: z.number().positive(),
    workdaysPerWeek: z.number().int().min(1).max(7),
    velocitySmoothingDays: z.number().int().positive(),
  }),
  snapshot: z.object({
    dir: z.string(),
    currentFile: z.string(),
  }),
  history: z.object({
    dir: z.string(),
  }),
  status: z.object({
    onTrackDelayDaysThreshold: z.number().min(0),
  }),
});

export type OntrackConfig = z.infer<typeof OntrackConfigSchema>;

export const defaultConfig: OntrackConfig = {
  llm: {
    model: "claude-sonnet-4-5",
    maxTokensPerCall: 1500,
    temperature: 0,
    mode: "mock",
  },
  capture: {
    gitMaxCommits: 500,
    syntheticOverlayPath: "fixtures/overlay.scenarios.json",
  },
  timeline: {
    hoursPerDay: 6,
    workdaysPerWeek: 5,
    velocitySmoothingDays: 3,
  },
  snapshot: {
    dir: "data/snapshots",
    currentFile: "data/current.json",
  },
  history: {
    dir: "data/history",
  },
  status: {
    onTrackDelayDaysThreshold: 0.5,
  },
};
