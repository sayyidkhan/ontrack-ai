import { z } from "zod";

const isoDateTime = z.string().datetime({ offset: true });

export const ActivityEventSchema = z.object({
  id: z.string(),
  ts: isoDateTime,
  source: z.enum(["git", "mcp", "synthetic"]),
  actor: z.string(),
  kind: z.string(),
  payload: z.unknown(),
  taskHint: z.string().optional(),
});
export type ActivityEvent = z.infer<typeof ActivityEventSchema>;

export const DisruptionSchema = z.object({
  id: z.string(),
  kind: z.enum(["leave", "downtime", "other"]),
  start: isoDateTime,
  end: isoDateTime,
  actor: z.string().optional(),
  note: z.string().optional(),
});
export type Disruption = z.infer<typeof DisruptionSchema>;

export const TaskSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: z.string(),
  estimateHours: z.number().min(0),
  dependsOn: z.array(z.string()),
  status: z.enum(["todo", "in_progress", "blocked", "done"]),
  owner: z.string().optional(),
});
export type Task = z.infer<typeof TaskSchema>;

export const ProjectSchema = z.object({
  id: z.string(),
  title: z.string(),
  tasks: z.array(TaskSchema),
  plannedStart: isoDateTime,
  plannedEnd: isoDateTime,
  disruptions: z.array(DisruptionSchema),
});
export type Project = z.infer<typeof ProjectSchema>;

export const TimelineEventSchema = z.object({
  id: z.string(),
  ts: isoDateTime,
  kind: z.enum(["scope_change", "velocity_shift", "blocker", "completion"]),
  note: z.string(),
  evidenceActivityIds: z.array(z.string()),
});
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;

export const RecommendationSchema = z.object({
  id: z.string(),
  kind: z.enum(["extend", "reduce_scope", "reallocate", "parallelize"]),
  note: z.string(),
  evidenceActivityIds: z.array(z.string()),
});
export type Recommendation = z.infer<typeof RecommendationSchema>;

export const TimelineStateSchema = z.object({
  projectId: z.string(),
  asOf: isoDateTime,
  velocity: z.object({
    itemsPerDay: z.number(),
    hoursPerDay: z.number(),
  }),
  scopeDelta: z.object({
    addedTaskIds: z.array(z.string()),
    removedTaskIds: z.array(z.string()),
    hoursDelta: z.number(),
  }),
  etaOriginal: isoDateTime,
  etaRecomputed: isoDateTime,
  delayDays: z.number(),
  status: z.enum(["on_track", "off_track"]),
  events: z.array(TimelineEventSchema),
  recommendations: z.array(RecommendationSchema),
});
export type TimelineState = z.infer<typeof TimelineStateSchema>;

export const ProjectSnapshotSchema = z.object({
  project: ProjectSchema,
  finalState: TimelineStateSchema,
  completedAt: isoDateTime,
});
export type ProjectSnapshot = z.infer<typeof ProjectSnapshotSchema>;
