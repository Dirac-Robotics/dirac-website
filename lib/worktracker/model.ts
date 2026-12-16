import { z } from "zod";

const id = z.uuid(),
  text = z.string().max(24000),
  member = z.int().nonnegative();
const owners = z.array(member).min(1).max(200);
const base = z.object({
  id,
  title: z.string().trim().min(1).max(160),
  outcome: text,
  owners,
});
const stage = z.enum([
  "Planned",
  "In progress",
  "In review",
  "Done",
  "Blocked",
]);
const progress = z.int().min(0).max(100);
const date = z.union([z.literal(""), z.iso.date()]).default("");
const log = z.object({
  kind: z.enum(["Daily", "Weekly"]),
  date: z.iso.date(),
  author: member,
  text,
  progress,
});
const workItem = base
  .extend({
    parent: id,
    stage,
    progress,
    constraints: text,
    startDate: date,
    dueDate: date,
    logs: z.array(log).max(5000),
  })
  .refine(
    (x) => !x.startDate || !x.dueDate || x.startDate <= x.dueDate,
    "Due date must follow start date.",
  )
  .refine(
    (x) => x.stage !== "Done" || x.progress === 100,
    "Completed items require 100% progress.",
  );
const file = z.object({
  name: z
    .string()
    .min(1)
    .max(255)
    .regex(/\.(pdf|txt|md)$/i),
  data: z.string().max(2800000).optional(),
});
const note = z.object({
  id,
  title: z.string().trim().min(1).max(160),
  outcome: text,
  author: member,
  status: z.enum(["Reading", "Useful", "Rejected", "Inconclusive"]),
  project: z.union([id, z.literal("")]),
  task: z.union([id, z.literal("")]),
  source: text,
  direction: z.string().max(500),
  date: z.iso.date(),
  file: file.nullable(),
});
export const change = z.object({
  revision: z.int().nonnegative(),
  db: z.object({
    goals: z
      .array(
        base.extend({
          scope: z.enum(["Personal", "Team"]),
          month: z.string().regex(/^\d{4}-(0[1-9]|1[012])$/),
        }),
      )
      .max(5000),
    projects: z.array(workItem).max(10000),
    tasks: z.array(workItem).max(50000),
    entries: z.array(note).max(50000),
  }),
});
export type Workspace = z.infer<typeof change>["db"];
export function validLinks(db: Workspace, members: Set<number>) {
  const all = [...db.goals, ...db.projects, ...db.tasks, ...db.entries];
  const goals = new Set(db.goals.map((g) => g.id)),
    projects = new Set(db.projects.map((p) => p.id)),
    tasks = new Map(db.tasks.map((t) => [t.id, t.parent]));
  return (
    new Set(all.map((x) => x.id)).size === all.length &&
    [...db.goals, ...db.projects, ...db.tasks].every((x) =>
      x.owners.every((m) => members.has(m)),
    ) &&
    db.projects.every((p) => goals.has(p.parent)) &&
    db.tasks.every((t) => projects.has(t.parent)) &&
    [...db.projects, ...db.tasks].every((x) =>
      x.logs.every((l) => members.has(l.author)),
    ) &&
    db.entries.every(
      (k) =>
        members.has(k.author) &&
        (!k.project || projects.has(k.project)) &&
        (!k.task || tasks.get(k.task) === k.project),
    )
  );
}
