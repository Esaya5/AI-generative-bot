export const PRIORITIES = ["High", "Medium", "Low"] as const;
export type Priority = (typeof PRIORITIES)[number];
export type PlanMode = "daily" | "weekly";

export interface TaskInput {
  id: string;
  title: string;
  priority: Priority;
  minutes: number;
}

export interface PlanItem {
  id: string;
  title: string;
  priority: Priority | null;
  minutes: number;
  done: boolean;
  kind: "task" | "break";
}

export interface PlanDay {
  label: string;
  items: PlanItem[];
}

export interface PlanResult {
  days: PlanDay[];
  unscheduled: { title: string; priority: Priority; minutes: number }[];
}

export const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;
export const BREAK_MINUTES = 10;
const FOCUS_LIMIT = 90;
const MIN_CHUNK = 15;

const RANK: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };

/**
 * Builds a prioritised schedule: High before Medium before Low (input order breaks ties).
 * Daily plans never split a task; weekly plans split a task only when it is longer than a whole day.
 * A short break is inserted after roughly 90 minutes of focused work.
 */
export function buildPlan(tasks: TaskInput[], options: { mode: PlanMode; minutesPerDay: number }): PlanResult {
  const { mode, minutesPerDay } = options;
  const labels: readonly string[] = mode === "weekly" ? WEEK_DAYS : ["Today"];
  const days: PlanDay[] = labels.map((label) => ({ label, items: [] }));
  const used = labels.map(() => 0);
  const sinceBreak = labels.map(() => 0);
  const unscheduled: PlanResult["unscheduled"] = [];

  const sorted = tasks
    .map((task, index) => ({ task, index }))
    .sort((a, b) => RANK[a.task.priority] - RANK[b.task.priority] || a.index - b.index)
    .map((entry) => entry.task);

  const place = (dayIndex: number, task: TaskInput, minutes: number, part: number, split: boolean) => {
    const day = days[dayIndex];
    if (!day) return;
    if ((sinceBreak[dayIndex] ?? 0) >= FOCUS_LIMIT && day.items.length > 0) {
      day.items.push({
        id: `break-${dayIndex}-${day.items.length}`,
        title: "Short break",
        priority: null,
        minutes: BREAK_MINUTES,
        done: false,
        kind: "break",
      });
      used[dayIndex] = (used[dayIndex] ?? 0) + BREAK_MINUTES;
      sinceBreak[dayIndex] = 0;
    }
    day.items.push({
      id: `${task.id}-${part}`,
      title: split ? `${task.title} (part ${part})` : task.title,
      priority: task.priority,
      minutes,
      done: false,
      kind: "task",
    });
    used[dayIndex] = (used[dayIndex] ?? 0) + minutes;
    sinceBreak[dayIndex] = (sinceBreak[dayIndex] ?? 0) + minutes;
  };

  const freeIn = (dayIndex: number) => {
    const needsBreak = (sinceBreak[dayIndex] ?? 0) >= FOCUS_LIMIT && (days[dayIndex]?.items.length ?? 0) > 0;
    return minutesPerDay - (used[dayIndex] ?? 0) - (needsBreak ? BREAK_MINUTES : 0);
  };

  if (mode === "daily") {
    for (const task of sorted) {
      if (task.minutes <= freeIn(0)) place(0, task, task.minutes, 1, false);
      else unscheduled.push({ title: task.title, priority: task.priority, minutes: task.minutes });
    }
    return { days, unscheduled };
  }

  let dayIndex = 0;
  for (const task of sorted) {
    let remaining = task.minutes;
    let part = 1;
    while (remaining > 0 && dayIndex < days.length) {
      const free = freeIn(dayIndex);
      const fitsWholeInFreshDay = part === 1 && remaining <= minutesPerDay && (used[dayIndex] ?? 0) > 0;
      if (free < Math.min(MIN_CHUNK, remaining) || (free < remaining && fitsWholeInFreshDay)) {
        dayIndex += 1;
        continue;
      }
      const chunk = Math.min(remaining, free);
      const split = part > 1 || chunk < remaining;
      place(dayIndex, task, chunk, part, split);
      remaining -= chunk;
      part += 1;
    }
    if (remaining > 0) unscheduled.push({ title: task.title, priority: task.priority, minutes: remaining });
  }
  return { days, unscheduled };
}

export const PLANNER_SAMPLE: Omit<TaskInput, "id">[] = [
  { title: "Finish client proposal for Northwind", priority: "High", minutes: 120 },
  { title: "Reply to priority emails", priority: "Medium", minutes: 30 },
  { title: "Prepare slides for Thursday's team update", priority: "High", minutes: 90 },
  { title: "Review Q3 budget spreadsheet", priority: "Medium", minutes: 60 },
  { title: "1:1 notes and feedback for Sam", priority: "Medium", minutes: 45 },
  { title: "Tidy shared drive folders", priority: "Low", minutes: 40 },
];
