import { describe, expect, it } from "vitest";

import { detectIntent, replyTo } from "@/lib/chat";
import { EMAIL_SAMPLE, generateEmail } from "@/lib/email";
import { MEETING_SAMPLE, summarizeMeeting } from "@/lib/meeting";
import { buildPlan, type TaskInput } from "@/lib/planner";
import { buildResearch, RESEARCH_SAMPLE } from "@/lib/research";

describe("email generator", () => {
  it("includes the recipient, every key detail and a tone-specific greeting", () => {
    const email = generateEmail(EMAIL_SAMPLE);
    expect(email.subject).toContain("Q3 marketing report");
    expect(email.body.startsWith("Dear Priya Nair,")).toBe(true);
    expect(email.body).toContain("• The regional sales data arrived four days late");
    expect(email.body).toContain("• New proposed delivery date is Friday 18 October");
    expect(generateEmail({ ...EMAIL_SAMPLE, tone: "Friendly" }).body.startsWith("Hi Priya,")).toBe(true);
  });

  it("regenerating produces a different draft", () => {
    expect(generateEmail(EMAIL_SAMPLE, 1).body).not.toBe(generateEmail(EMAIL_SAMPLE, 0).body);
  });
});

describe("meeting summarizer", () => {
  const result = summarizeMeeting(MEETING_SAMPLE);

  it("extracts decisions", () => {
    expect(result.decisions).toHaveLength(2);
    expect(result.decisions.join(" ")).toContain("11 November");
  });

  it("extracts action items with their owners", () => {
    expect(result.actions).toContain("Aisha — Prepare the updated launch email sequence by Friday.");
    expect(result.actions).toContain("Tom — Book the usability testing sessions with five customers by 30 October.");
    expect(result.actions).toContain("Unassigned — Share the meeting recording with the wider team.");
  });

  it("extracts deadlines", () => {
    const text = result.deadlines.join("\n");
    expect(text).toContain("Friday —");
    expect(text).toContain("Next Wednesday —");
    expect(text).toContain("30 October —");
    expect(text).toContain("End of week —");
  });
});

describe("task planner", () => {
  const tasks: TaskInput[] = [
    { id: "a", title: "Low task", priority: "Low", minutes: 60 },
    { id: "b", title: "High task", priority: "High", minutes: 60 },
    { id: "c", title: "Medium task", priority: "Medium", minutes: 60 },
  ];

  it("schedules High before Medium before Low", () => {
    const plan = buildPlan(tasks, { mode: "daily", minutesPerDay: 480 });
    const titles = plan.days[0]?.items.filter((i) => i.kind === "task").map((i) => i.title);
    expect(titles).toEqual(["High task", "Medium task", "Low task"]);
  });

  it("never plans more than the available time and lists what did not fit", () => {
    const plan = buildPlan(tasks, { mode: "daily", minutesPerDay: 130 });
    const total = plan.days[0]?.items.reduce((sum, i) => sum + i.minutes, 0) ?? 0;
    expect(total).toBeLessThanOrEqual(130);
    expect(plan.unscheduled.map((t) => t.title)).toEqual(["Low task"]);
  });

  it("spreads a weekly plan over Monday to Friday", () => {
    const plan = buildPlan([{ id: "x", title: "Big project", priority: "High", minutes: 300 }], {
      mode: "weekly",
      minutesPerDay: 120,
    });
    expect(plan.days.map((d) => d.label)).toEqual(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
    expect(plan.days.slice(0, 3).map((d) => d.items.reduce((s, i) => s + i.minutes, 0))).toEqual([120, 120, 60]);
    expect(plan.unscheduled).toEqual([]);
  });
});

describe("research assistant", () => {
  it("uses only sentences from the pasted text as insights", () => {
    const result = buildResearch(RESEARCH_SAMPLE);
    expect(result.insights.length).toBeGreaterThan(1);
    for (const insight of result.insights) expect(RESEARCH_SAMPLE.text).toContain(insight);
  });

  it("returns questions rather than claims or citations for a topic alone", () => {
    const result = buildResearch({ topic: "Remote onboarding", text: "" });
    expect(result.overview).toContain("no external sources were consulted");
    expect(result.insights.every((i) => i.endsWith("?"))).toBe(true);
    expect(JSON.stringify(result)).not.toMatch(/https?:|\(\d{4}\)|et al/);
  });
});

describe("chatbot", () => {
  it("recognises the four workplace request types", () => {
    expect(detectIntent("Write an email to Sam about the launch")).toBe("email");
    expect(detectIntent("Summarize these notes: ...")).toBe("meeting");
    expect(detectIntent("Plan my day: a, b, c")).toBe("planning");
    expect(detectIntent("Plan my day: finish the report, reply to emails")).toBe("planning");
    expect(detectIntent("Help me research hybrid work")).toBe("research");
  });

  it("drafts an email and links to the email tool", () => {
    const reply = replyTo("Write a friendly email to Jordan about moving our project review to Thursday");
    expect(reply.text).toContain("Hi Jordan,");
    expect(reply.link?.to).toBe("/email");
  });
});
