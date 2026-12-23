import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Coffee, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import {
  CopyButton,
  Disclaimer,
  EmptyOutput,
  FieldError,
  fieldClass,
  GenerateButton,
  Generating,
  PageContainer,
  Panel,
  PromptDetails,
  SaveButton,
  Segmented,
  SimulatedBadge,
  ToolHeader,
  useSimulatedRun,
} from "@/components/tool-shell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLocalStorage } from "@/hooks/use-local-storage";
import {
  buildPlan,
  PLANNER_SAMPLE,
  PRIORITIES,
  type PlanMode,
  type PlanResult,
  type Priority,
  type TaskInput,
} from "@/lib/planner";
import { promptTemplates } from "@/lib/prompts";
import { formatDuration, formatTime, uid } from "@/lib/text";
import { getTool } from "@/lib/tools";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "AI Task Planner – AI Workplace Productivity Assistant" },
      { name: "description", content: "Turn your tasks, priorities and available time into a daily or weekly schedule of time blocks." },
      { property: "og:title", content: "AI Task Planner" },
      { property: "og:description", content: "Turn your tasks, priorities and available time into a daily or weekly schedule of time blocks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlannerPage,
});

interface PlannerState {
  tasks: TaskInput[];
  mode: PlanMode;
  hours: number;
  start: string;
  plan: PlanResult | null;
  planStart: string;
}

const INITIAL: PlannerState = {
  tasks: [{ id: "task-initial", title: "", priority: "Medium", minutes: 30 }],
  mode: "daily",
  hours: 6,
  start: "09:00",
  plan: null,
  planStart: "09:00",
};

const MODE_LABELS = ["Daily", "Weekly"] as const;

const PRIORITY_STYLE: Record<Priority, string> = {
  High: "bg-destructive/10 text-destructive",
  Medium: "bg-warning/12 text-warning",
  Low: "bg-success/12 text-success",
};

function startMinutes(time: string): number {
  const [h, m] = time.split(":");
  const value = Number(h) * 60 + Number(m);
  return Number.isFinite(value) ? value : 540;
}

function planToText(plan: PlanResult, start: string): string {
  const days = plan.days
    .filter((day) => day.items.length > 0)
    .map((day) => {
      let clock = startMinutes(start);
      const lines = day.items.map((item) => {
        const from = clock;
        clock += item.minutes;
        const label = item.kind === "break" ? "Short break" : `${item.done ? "[x]" : "[ ]"} ${item.title} (${item.priority})`;
        return `${formatTime(from)} – ${formatTime(clock)}  ${label}`;
      });
      return `${day.label.toUpperCase()}\n${lines.join("\n")}`;
    });
  const left = plan.unscheduled.length
    ? `\n\nNOT SCHEDULED\n${plan.unscheduled.map((t) => `• ${t.title} (${t.priority}, ${formatDuration(t.minutes)})`).join("\n")}`
    : "";
  return days.join("\n\n") + left;
}

function PlannerPage() {
  const tool = getTool("planner");
  const [state, setState] = useLocalStorage<PlannerState>("awpa:planner", INITIAL);
  const [error, setError] = useState<string>();
  const { loading, run } = useSimulatedRun();
  const set = (patch: Partial<PlannerState>) => setState((prev) => ({ ...prev, ...patch }));

  const updateTask = (id: string, patch: Partial<TaskInput>) =>
    setState((prev) => ({ ...prev, tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));

  const generate = () => {
    const tasks = state.tasks.filter((t) => t.title.trim());
    if (tasks.length === 0) {
      setError("Add at least one task with a name.");
      return;
    }
    if (tasks.some((t) => !Number.isFinite(t.minutes) || t.minutes < 5 || t.minutes > 480)) {
      setError("Each task needs a duration between 5 and 480 minutes.");
      return;
    }
    if (!Number.isFinite(state.hours) || state.hours < 0.5 || state.hours > 12) {
      setError("Available time must be between 0.5 and 12 hours per day.");
      return;
    }
    setError(undefined);
    run(() => {
      const plan = buildPlan(
        tasks.map((t) => ({ ...t, title: t.title.trim() })),
        { mode: state.mode, minutesPerDay: Math.round(state.hours * 60) },
      );
      set({ plan, planStart: state.start });
    });
  };

  const updateItem = (dayIndex: number, itemId: string, patch: { title?: string; minutes?: number; done?: boolean }) =>
    setState((prev) =>
      prev.plan
        ? {
            ...prev,
            plan: {
              ...prev.plan,
              days: prev.plan.days.map((day, i) =>
                i === dayIndex
                  ? { ...day, items: day.items.map((item) => (item.id === itemId ? { ...item, ...patch } : item)) }
                  : day,
              ),
            },
          }
        : prev,
    );

  const removeItem = (dayIndex: number, itemId: string) =>
    setState((prev) =>
      prev.plan
        ? {
            ...prev,
            plan: {
              ...prev.plan,
              days: prev.plan.days.map((day, i) =>
                i === dayIndex ? { ...day, items: day.items.filter((item) => item.id !== itemId) } : day,
              ),
            },
          }
        : prev,
    );

  const plan = state.plan;
  const allTasks = plan ? plan.days.flatMap((d) => d.items).filter((i) => i.kind === "task") : [];
  const doneCount = allTasks.filter((i) => i.done).length;
  const planText = plan ? planToText(plan, state.planStart) : "";

  return (
    <PageContainer>
      <ToolHeader
        tool={tool}
        onSample={() => {
          setError(undefined);
          set({ tasks: PLANNER_SAMPLE.map((t, i) => ({ ...t, id: `sample-${i}` })), hours: 6, start: "09:00" });
        }}
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Your tasks" description="Add each task with a priority and how long it will take." className="lg:col-span-2">
          <ul className="space-y-3">
            {state.tasks.map((task, index) => (
              <li key={task.id} className="rounded-xl border border-border bg-muted/40 p-3">
                <div className="flex items-center gap-2">
                  <Input
                    aria-label={`Task ${index + 1} name`}
                    className={fieldClass}
                    placeholder="Task name"
                    maxLength={100}
                    value={task.title}
                    onChange={(e) => updateTask(task.id, { title: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove task ${index + 1}`}
                    disabled={state.tasks.length === 1}
                    onClick={() => set({ tasks: state.tasks.filter((t) => t.id !== task.id) })}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 />
                  </Button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Select value={task.priority} onValueChange={(v) => updateTask(task.id, { priority: v as Priority })}>
                    <SelectTrigger aria-label={`Task ${index + 1} priority`} className={fieldClass}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="relative">
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={5}
                      max={480}
                      step={5}
                      aria-label={`Task ${index + 1} duration in minutes`}
                      className={`pr-12 ${fieldClass}`}
                      value={Number.isFinite(task.minutes) ? task.minutes : ""}
                      onChange={(e) => updateTask(task.id, { minutes: e.target.valueAsNumber })}
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
                      min
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Button
            type="button"
            variant="outline"
            className="mt-3 w-full rounded-xl border-dashed"
            disabled={state.tasks.length >= 20}
            onClick={() => set({ tasks: [...state.tasks, { id: uid(), title: "", priority: "Medium", minutes: 30 }] })}
          >
            <Plus /> Add task
          </Button>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="hours">Hours per day</Label>
              <Input
                id="hours"
                type="number"
                min={0.5}
                max={12}
                step={0.5}
                className={`mt-1.5 ${fieldClass}`}
                value={Number.isFinite(state.hours) ? state.hours : ""}
                onChange={(e) => set({ hours: e.target.valueAsNumber })}
              />
            </div>
            <div>
              <Label htmlFor="start">Start time</Label>
              <Input
                id="start"
                type="time"
                className={`mt-1.5 ${fieldClass}`}
                value={state.start}
                onChange={(e) => set({ start: e.target.value || "09:00" })}
              />
            </div>
          </div>

          <div className="mt-4">
            <p className="mb-1.5 text-sm font-medium text-foreground">Schedule type</p>
            <Segmented
              label="Schedule type"
              value={state.mode === "daily" ? "Daily" : "Weekly"}
              options={MODE_LABELS}
              onChange={(v) => set({ mode: v === "Daily" ? "daily" : "weekly" })}
            />
          </div>

          <FieldError message={error} />
          <div className="pt-4">
            <GenerateButton loading={loading} loadingLabel="Building schedule…" onClick={generate}>
              Generate Schedule
            </GenerateButton>
          </div>
        </Panel>

        <Panel
          title="Prioritized schedule"
          description="Edit names and durations, and tick tasks off as you go."
          action={plan && !loading ? <SimulatedBadge /> : undefined}
          className="lg:col-span-3"
        >
          {loading ? (
            <Generating label="Ordering tasks by priority and fitting them into time blocks…" />
          ) : plan ? (
            <div className="animate-fade-up flex flex-1 flex-col gap-5">
              <div className="rounded-xl bg-muted p-4">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">Progress</span>
                  <span className="text-muted-foreground">
                    {doneCount} of {allTasks.length} tasks complete
                  </span>
                </div>
                <Progress value={allTasks.length ? (doneCount / allTasks.length) * 100 : 0} className="h-2" />
              </div>

              {plan.days.map((day, dayIndex) => {
                let clock = startMinutes(state.planStart);
                const total = day.items.reduce((sum, item) => sum + (Number.isFinite(item.minutes) ? item.minutes : 0), 0);
                return (
                  <div key={day.label}>
                    <div className="mb-2 flex items-baseline justify-between">
                      <h3 className="text-sm font-bold text-foreground">{day.label}</h3>
                      <span className="text-xs text-muted-foreground">
                        {day.items.length ? `${formatDuration(total)} planned` : "Nothing scheduled"}
                      </span>
                    </div>
                    {day.items.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
                        Free day – all tasks fit earlier in the week.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {day.items.map((item) => {
                          const minutes = Number.isFinite(item.minutes) ? item.minutes : 0;
                          const from = clock;
                          clock += minutes;
                          const time = `${formatTime(from)} – ${formatTime(clock)}`;
                          if (item.kind === "break") {
                            return (
                              <li
                                key={item.id}
                                className="flex items-center gap-3 rounded-xl border border-dashed border-border px-4 py-2 text-sm text-muted-foreground"
                              >
                                <Coffee className="size-4 shrink-0" aria-hidden />
                                <span className="w-36 shrink-0 text-xs tabular-nums">{time}</span>
                                <span>Short break</span>
                              </li>
                            );
                          }
                          return (
                            <li
                              key={item.id}
                              className={cn(
                                "rounded-xl border border-border bg-card p-3 transition-colors",
                                item.done && "bg-muted/60",
                              )}
                            >
                              <div className="flex items-center gap-3">
                                <Checkbox
                                  checked={item.done}
                                  onCheckedChange={(v) => updateItem(dayIndex, item.id, { done: v === true })}
                                  aria-label={`Mark “${item.title}” complete`}
                                  className="size-5 rounded-md"
                                />
                                <Input
                                  aria-label="Task name"
                                  value={item.title}
                                  maxLength={120}
                                  onChange={(e) => updateItem(dayIndex, item.id, { title: e.target.value })}
                                  className={cn(
                                    "h-8 min-w-0 flex-1 border-transparent bg-transparent px-2 font-medium shadow-none hover:border-input focus-visible:border-ring focus-visible:bg-card",
                                    item.done && "text-muted-foreground line-through",
                                  )}
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Remove “${item.title}” from schedule`}
                                  onClick={() => removeItem(dayIndex, item.id)}
                                  className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2 />
                                </Button>
                              </div>
                              <div className="mt-2 flex flex-wrap items-center gap-2 pl-8 text-xs">
                                <span className="font-medium text-accent-foreground tabular-nums">{time}</span>
                                {item.priority && (
                                  <span className={cn("rounded-full px-2 py-0.5 font-semibold", PRIORITY_STYLE[item.priority])}>
                                    {item.priority}
                                  </span>
                                )}
                                <label className="ml-auto flex items-center gap-1.5 text-muted-foreground">
                                  <Input
                                    type="number"
                                    min={5}
                                    max={480}
                                    step={5}
                                    aria-label={`Duration of “${item.title}” in minutes`}
                                    value={Number.isFinite(item.minutes) ? item.minutes : ""}
                                    onChange={(e) => updateItem(dayIndex, item.id, { minutes: e.target.valueAsNumber })}
                                    className="h-7 w-16 rounded-lg px-2 text-xs"
                                  />
                                  min
                                </label>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                );
              })}

              {plan.unscheduled.length > 0 && (
                <div className="rounded-xl border border-warning/30 bg-warning/8 p-4">
                  <p className="text-sm font-semibold text-foreground">Did not fit in the available time</p>
                  <ul className="mt-1.5 space-y-1 text-sm text-muted-foreground">
                    {plan.unscheduled.map((t) => (
                      <li key={`${t.title}-${t.minutes}`}>
                        • {t.title} — {t.priority} priority, {formatDuration(t.minutes)} remaining
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Increase the hours per day{state.mode === "daily" ? ", switch to a weekly schedule" : ""} or shorten a task, then generate again.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <CopyButton text={planText} />
                <SaveButton tool="planner" title={`${state.mode === "daily" ? "Daily" : "Weekly"} schedule`} content={planText} />
              </div>
            </div>
          ) : (
            <EmptyOutput
              icon={CalendarClock}
              title="No schedule yet"
              hint="Add your tasks on the left, or load the sample, then choose Generate Schedule."
            />
          )}
        </Panel>
      </div>

      <PromptDetails prompt={promptTemplates.planner(state.tasks, state.mode, state.hours, state.start)} />
      <Disclaimer />
    </PageContainer>
  );
}
