import { describe, it, expect } from "vitest";
import {
  ActivityEventSchema,
  DisruptionSchema,
  TaskSchema,
  ProjectSchema,
  TimelineEventSchema,
  RecommendationSchema,
  TimelineStateSchema,
  ProjectSnapshotSchema,
} from "./schema";

const iso = "2026-04-24T10:00:00.000Z";
const isoLater = "2026-04-26T10:00:00.000Z";

describe("ActivityEventSchema", () => {
  it("accepts a valid event", () => {
    const r = ActivityEventSchema.safeParse({
      id: "a1",
      ts: iso,
      source: "git",
      actor: "alice@example.com",
      kind: "commit",
      payload: { sha: "abc" },
    });
    expect(r.success).toBe(true);
  });

  it("rejects invalid source enum", () => {
    const r = ActivityEventSchema.safeParse({
      id: "a1",
      ts: iso,
      source: "invalid",
      actor: "alice",
      kind: "commit",
      payload: {},
    });
    expect(r.success).toBe(false);
  });
});

describe("DisruptionSchema", () => {
  it("accepts a valid leave disruption", () => {
    const r = DisruptionSchema.safeParse({
      id: "d1",
      kind: "leave",
      start: iso,
      end: isoLater,
    });
    expect(r.success).toBe(true);
  });

  it("rejects bad kind", () => {
    const r = DisruptionSchema.safeParse({
      id: "d1",
      kind: "vacation",
      start: iso,
      end: isoLater,
    });
    expect(r.success).toBe(false);
  });
});

describe("TaskSchema", () => {
  it("accepts a valid task", () => {
    const r = TaskSchema.safeParse({
      id: "t1",
      title: "Implement login",
      type: "auth",
      estimateHours: 4,
      dependsOn: [],
      status: "todo",
    });
    expect(r.success).toBe(true);
  });

  it("rejects negative estimateHours", () => {
    const r = TaskSchema.safeParse({
      id: "t1",
      title: "x",
      type: "auth",
      estimateHours: -1,
      dependsOn: [],
      status: "todo",
    });
    expect(r.success).toBe(false);
  });
});

describe("ProjectSchema", () => {
  it("accepts a valid project", () => {
    const r = ProjectSchema.safeParse({
      id: "p1",
      title: "Demo",
      tasks: [],
      plannedStart: iso,
      plannedEnd: isoLater,
      disruptions: [],
    });
    expect(r.success).toBe(true);
  });

  it("rejects missing tasks array", () => {
    const r = ProjectSchema.safeParse({
      id: "p1",
      title: "Demo",
      plannedStart: iso,
      plannedEnd: isoLater,
      disruptions: [],
    });
    expect(r.success).toBe(false);
  });
});

describe("TimelineEventSchema", () => {
  it("accepts a valid timeline event", () => {
    const r = TimelineEventSchema.safeParse({
      id: "te1",
      ts: iso,
      kind: "blocker",
      note: "DB down",
      evidenceActivityIds: ["a1"],
    });
    expect(r.success).toBe(true);
  });

  it("rejects invalid kind", () => {
    const r = TimelineEventSchema.safeParse({
      id: "te1",
      ts: iso,
      kind: "celebration",
      note: "x",
      evidenceActivityIds: [],
    });
    expect(r.success).toBe(false);
  });
});

describe("RecommendationSchema", () => {
  it("accepts a valid recommendation", () => {
    const r = RecommendationSchema.safeParse({
      id: "r1",
      kind: "extend",
      note: "Add 2 days buffer",
      evidenceActivityIds: ["a1"],
    });
    expect(r.success).toBe(true);
  });

  it("rejects unknown kind", () => {
    const r = RecommendationSchema.safeParse({
      id: "r1",
      kind: "rewrite",
      note: "x",
      evidenceActivityIds: [],
    });
    expect(r.success).toBe(false);
  });
});

describe("TimelineStateSchema", () => {
  it("accepts a valid timeline state", () => {
    const r = TimelineStateSchema.safeParse({
      projectId: "p1",
      asOf: iso,
      velocity: { itemsPerDay: 1.5, hoursPerDay: 5 },
      scopeDelta: { addedTaskIds: [], removedTaskIds: [], hoursDelta: 0 },
      etaOriginal: iso,
      etaRecomputed: isoLater,
      delayDays: 1,
      status: "on_track",
      events: [],
      recommendations: [],
    });
    expect(r.success).toBe(true);
  });

  it("rejects invalid status enum", () => {
    const r = TimelineStateSchema.safeParse({
      projectId: "p1",
      asOf: iso,
      velocity: { itemsPerDay: 1, hoursPerDay: 5 },
      scopeDelta: { addedTaskIds: [], removedTaskIds: [], hoursDelta: 0 },
      etaOriginal: iso,
      etaRecomputed: iso,
      delayDays: 0,
      status: "doomed",
      events: [],
      recommendations: [],
    });
    expect(r.success).toBe(false);
  });
});

describe("ProjectSnapshotSchema", () => {
  it("accepts a valid snapshot", () => {
    const r = ProjectSnapshotSchema.safeParse({
      project: {
        id: "p1",
        title: "Demo",
        tasks: [],
        plannedStart: iso,
        plannedEnd: isoLater,
        disruptions: [],
      },
      finalState: {
        projectId: "p1",
        asOf: iso,
        velocity: { itemsPerDay: 1, hoursPerDay: 5 },
        scopeDelta: { addedTaskIds: [], removedTaskIds: [], hoursDelta: 0 },
        etaOriginal: iso,
        etaRecomputed: isoLater,
        delayDays: 1,
        status: "on_track",
        events: [],
        recommendations: [],
      },
      completedAt: isoLater,
    });
    expect(r.success).toBe(true);
  });

  it("rejects missing finalState", () => {
    const r = ProjectSnapshotSchema.safeParse({
      project: {
        id: "p1",
        title: "Demo",
        tasks: [],
        plannedStart: iso,
        plannedEnd: isoLater,
        disruptions: [],
      },
      completedAt: isoLater,
    });
    expect(r.success).toBe(false);
  });
});
