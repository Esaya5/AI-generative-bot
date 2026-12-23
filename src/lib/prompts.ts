import type { EmailInput } from "./email";
import type { PlanMode, TaskInput } from "./planner";
import type { ResearchInput } from "./research";
import { formatDuration } from "./text";

/** The five elements every tool's prompt template is built from. */
export interface StructuredPrompt {
  role: string;
  task: string;
  context: string;
  constraints: string[];
  format: string;
}

const or = (value: string, placeholder: string) => (value.trim() ? value.trim() : placeholder);

const SHARED_CONSTRAINTS = [
  "Do not invent facts, names, figures, sources or citations.",
  "Use clear, professional workplace language.",
  "Do not include sensitive or confidential information.",
];

export const promptTemplates = {
  email(input: EmailInput): StructuredPrompt {
    return {
      role: "You are an experienced business communication specialist who writes clear, well-structured workplace emails.",
      task: `Write a ${input.tone.toLowerCase()} email to ${or(input.recipient, "[recipient]")} with this purpose: ${or(input.purpose, "[purpose]")}.`,
      context: `Recipient: ${or(input.recipient, "[recipient]")}\nPurpose: ${or(input.purpose, "[purpose]")}\nKey details:\n${or(input.details, "[key details]")}\nTone: ${input.tone}`,
      constraints: [
        `Keep a consistently ${input.tone.toLowerCase()} tone from greeting to sign-off.`,
        "Include every key detail supplied by the user and nothing that was not supplied.",
        "Keep the email under 200 words and end with one clear next step.",
        ...SHARED_CONSTRAINTS,
      ],
      format: "Subject: one concise line.\nBody: greeting, opening sentence, key details (bullets if more than one), clear request, closing line, sign-off with a [Your name] placeholder.",
    };
  },

  meeting(notes: string): StructuredPrompt {
    return {
      role: "You are a meticulous executive assistant who turns raw meeting notes into accurate, structured minutes.",
      task: "Summarise the meeting notes and extract every decision, action item and deadline.",
      context: `Meeting notes:\n${or(notes, "[meeting notes]")}`,
      constraints: [
        "Use only information that appears in the notes.",
        "Name the owner of each action item when the notes mention one; otherwise mark it as Unassigned.",
        "Keep each bullet to a single sentence.",
        "If a section has no content, state that none was identified.",
        ...SHARED_CONSTRAINTS,
      ],
      format: "Four sections with headings: Summary (short paragraph), Decisions (bullets), Action Items (Owner — task), Deadlines (Date — what is due).",
    };
  },

  planner(tasks: TaskInput[], mode: PlanMode, hoursPerDay: number, startTime: string): StructuredPrompt {
    const list = tasks.filter((t) => t.title.trim());
    return {
      role: "You are a productivity coach who builds realistic, prioritised work schedules.",
      task: `Create a ${mode} schedule that orders the tasks by priority and fits them into the available time.`,
      context: `Tasks:\n${
        list.length
          ? list.map((t) => `- ${t.title.trim()} (${t.priority} priority, ${formatDuration(t.minutes)})`).join("\n")
          : "[task list]"
      }\nAvailable time: ${hoursPerDay} hours per day, starting at ${startTime}\nSchedule type: ${mode === "weekly" ? "Weekly (Monday to Friday)" : "Daily"}`,
      constraints: [
        "Schedule High priority tasks first, then Medium, then Low.",
        "Never schedule more than the available time per day.",
        "Add a short break after about 90 minutes of focused work.",
        "List any task that does not fit as unscheduled instead of dropping it.",
        ...SHARED_CONSTRAINTS.slice(1),
      ],
      format: "Time blocks grouped by day. Each block: start time – end time, task name, priority and duration.",
    };
  },

  research(input: ResearchInput): StructuredPrompt {
    return {
      role: "You are a careful research analyst who writes balanced, easy-to-scan briefs for busy professionals.",
      task: `Produce a structured research brief on ${or(input.topic, "[topic]")}${input.text.trim() ? " using only the supplied text" : ""}.`,
      context: `Topic: ${or(input.topic, "[topic]")}\nSource text:\n${or(input.text, "[no article text provided]")}`,
      constraints: [
        "Base every insight on the supplied text; if no text is supplied, provide questions to investigate rather than claims.",
        "Never fabricate sources, citations, statistics or quotations.",
        "Keep each insight and recommendation to one or two sentences.",
        "Make recommendations practical and actionable for a workplace team.",
        ...SHARED_CONSTRAINTS.slice(1),
      ],
      format: "Three sections with headings: Overview (short paragraph), Key Insights (bullets), Recommendations (bullets).",
    };
  },

  chat(message: string, intent: string, turns: number): StructuredPrompt {
    return {
      role: "You are a helpful workplace productivity assistant that supports emails, meetings, planning and research.",
      task: "Reply to the user's latest message with practical, concise help.",
      context: `Latest message: ${or(message, "[user message]")}\nDetected request type: ${intent}\nEarlier messages in this conversation: ${turns}`,
      constraints: [
        "Stay within workplace productivity topics: emails, meetings, planning and research.",
        "Ask for missing details instead of guessing them.",
        "Keep the reply short and easy to scan.",
        ...SHARED_CONSTRAINTS,
      ],
      format: "A short conversational reply. Use bullets or numbered steps when listing more than two items.",
    };
  },
};

export function renderPrompt(prompt: StructuredPrompt): string {
  return [
    `ROLE\n${prompt.role}`,
    `TASK\n${prompt.task}`,
    `USER CONTEXT\n${prompt.context}`,
    `CONSTRAINTS\n${prompt.constraints.map((c) => `- ${c}`).join("\n")}`,
    `DESIRED OUTPUT FORMAT\n${prompt.format}`,
  ].join("\n\n");
}
