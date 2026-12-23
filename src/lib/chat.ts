import { generateEmail, type Tone } from "./email";
import { summarizeMeeting } from "./meeting";
import { buildPlan, type Priority, type TaskInput } from "./planner";
import { buildResearch } from "./research";
import { capitalize, formatDuration, formatTime, splitSentences, stripEnd } from "./text";

export type ChatIntent = "greeting" | "thanks" | "email" | "meeting" | "planning" | "research" | "help" | "general";
export type ToolLink = "/email" | "/meetings" | "/planner" | "/research";

export interface ChatReply {
  intent: ChatIntent;
  text: string;
  link?: { to: ToolLink; label: string };
}

export const SUGGESTED_PROMPTS = [
  "Write a friendly email to Jordan about moving our project review to Thursday",
  "Summarize these notes: We agreed to launch the survey on Monday. Lena will draft the questions by Friday. Omar needs to book the room.",
  "Plan my day: finish the urgent budget report, reply to emails, prepare slides for tomorrow, tidy my inbox later",
  "Help me research remote onboarding best practices",
];

export function detectIntent(message: string): ChatIntent {
  const m = message.toLowerCase();
  // When several request types are mentioned, the one named first wins
  // ("Plan my day: reply to emails, ..." is a planning request).
  const candidates: [ChatIntent, RegExp][] = [
    ["email", /\b(e-?mail|reply to|write to|message to|draft a (note|message))\b/],
    ["meeting", /\b(meeting|minutes|summari[sz]e|notes|action items?|recap)\b/],
    ["planning", /\b(plan|schedule|priorit\w*|to-?do|tasks?|my day|my week|time ?block|organi[sz]e my)\b/],
    ["research", /\b(research|article|topic|explain|overview|learn about|insights?|findings)\b/],
  ];
  let best: { intent: ChatIntent; index: number } | null = null;
  for (const [intent, pattern] of candidates) {
    const index = m.search(pattern);
    if (index >= 0 && (!best || index < best.index)) best = { intent, index };
  }
  if (best) return best.intent;
  if (/\b(help|what can you do|how do (i|you)|features?|tools?)\b/.test(m)) return "help";
  if (/\b(thanks|thank you|cheers|appreciate)\b/.test(m)) return "thanks";
  if (m.length < 40 && /^(hi|hello|hey|good (morning|afternoon|evening)|greetings)\b/.test(m.trim())) return "greeting";
  return "general";
}

function emailReply(message: string): ChatReply {
  const link = { to: "/email" as const, label: "Open Smart Email Generator" };
  const recipient = /\bto\s+((?:my|the|our)\s+[a-z]+(?:\s[a-z]+)?|[A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/.exec(message)?.[1];
  const purpose = /\b(?:about|regarding|asking for|requesting|to ask for|to request)\s+(.+)/i.exec(message)?.[1];
  if (!recipient || !purpose || stripEnd(purpose).length < 4) {
    return {
      intent: "email",
      link,
      text: "I can draft that. To write a useful email I need two things:\n\n1. Who it is for (for example “to Jordan”)\n2. What it is about (for example “about moving the review to Thursday”)\n\nYou can also add a tone: formal, friendly or persuasive. For more control, use the Smart Email Generator.",
    };
  }
  const lower = message.toLowerCase();
  const tone: Tone = /persuasive|convinc|persuade/.test(lower)
    ? "Persuasive"
    : /friendly|casual|informal|warm/.test(lower)
      ? "Friendly"
      : "Formal";
  const email = generateEmail({ recipient: capitalize(recipient), purpose: stripEnd(purpose), details: "", tone });
  const body = email.body;
  return {
    intent: "email",
    link,
    text: `Here is a ${tone.toLowerCase()} draft you can adapt:\n\nSubject: ${email.subject}\n\n${body}\n\nAdd specific details (dates, numbers, context) before sending.`,
  };
}

function meetingReply(message: string): ChatReply {
  const link = { to: "/meetings" as const, label: "Open Meeting Notes Summarizer" };
  const notes = message.includes(":") ? message.slice(message.indexOf(":") + 1) : message;
  if (splitSentences(notes).length < 2) {
    return {
      intent: "meeting",
      link,
      text: "Paste your meeting notes after a colon and I will pull out the summary, decisions, action items and deadlines. For example:\n\n“Summarize these notes: We agreed to … Sam will … by Friday.”\n\nTip: notes that name an owner and a date for each task give the best results.",
    };
  }
  const result = summarizeMeeting(notes);
  const list = (items: string[]) => (items.length ? items.map((i) => `• ${i}`).join("\n") : "• None identified in the notes.");
  return {
    intent: "meeting",
    link,
    text: `Summary\n${result.summary}\n\nDecisions\n${list(result.decisions)}\n\nAction items\n${list(result.actions)}\n\nDeadlines\n${list(result.deadlines)}`,
  };
}

function parseTasks(message: string): TaskInput[] {
  const body = message.includes(":") ? message.slice(message.indexOf(":") + 1) : "";
  return body
    .split(/,|;|\n|\band\b/)
    .map((raw) => raw.trim())
    .filter((raw) => raw.length > 2)
    .map((raw, index) => {
      const lower = raw.toLowerCase();
      const priority: Priority = /urgent|asap|important|critical|deadline|today|tomorrow|high/.test(lower)
        ? "High"
        : /later|someday|optional|if time|low|whenever/.test(lower)
          ? "Low"
          : "Medium";
      const hours = /(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)\b/.exec(lower)?.[1];
      const mins = /(\d+)\s*(?:m|min|mins|minutes?)\b/.exec(lower)?.[1];
      const minutes = hours ? Math.round(Number(hours) * 60) : mins ? Number(mins) : 45;
      const title = stripEnd(
        raw.replace(/\(?\b\d+(?:\.\d+)?\s*(?:h|hr|hrs|hours?|m|min|mins|minutes?)\b\)?/gi, "").replace(/\s{2,}/g, " "),
      );
      return { id: `chat-${index}`, title: capitalize(title), priority, minutes: Math.min(480, Math.max(5, minutes)) };
    });
}

function planningReply(message: string): ChatReply {
  const link = { to: "/planner" as const, label: "Open AI Task Planner" };
  const tasks = parseTasks(message);
  if (tasks.length < 2) {
    return {
      intent: "planning",
      link,
      text: "Happy to help you plan. List your tasks after a colon, separated by commas, and I will order them into time blocks. For example:\n\n“Plan my day: finish the urgent report (2h), reply to emails (30 min), tidy my inbox later”\n\nWords like “urgent” or “later” help me set priorities. I assume 45 minutes when no duration is given.",
    };
  }
  const plan = buildPlan(tasks, { mode: "daily", minutesPerDay: 480 });
  let clock = 9 * 60;
  const lines = (plan.days[0]?.items ?? []).map((item) => {
    const start = clock;
    clock += item.minutes;
    const label = item.kind === "break" ? "Short break" : `${item.title} — ${item.priority} priority`;
    return `${formatTime(start)} – ${formatTime(clock)}  ${label} (${formatDuration(item.minutes)})`;
  });
  const left = plan.unscheduled.length
    ? `\n\nDid not fit into an 8-hour day: ${plan.unscheduled.map((t) => t.title).join(", ")}.`
    : "";
  return {
    intent: "planning",
    link,
    text: `Here is a prioritised plan starting at 9:00 AM:\n\n${lines.join("\n")}${left}\n\nUse the AI Task Planner to adjust durations, switch to a weekly view and tick tasks off.`,
  };
}

function researchReply(message: string): ChatReply {
  const link = { to: "/research" as const, label: "Open AI Research Assistant" };
  const topic = stripEnd(
    /\b(?:research(?:ing)?|learn about|overview of|explain|insights? (?:on|about|into)|about|on)\s+(.+)/i.exec(message)?.[1] ?? "",
  ).replace(/^(?:the topic of|on|about|into)\s+/i, "");
  if (topic.length < 3) {
    return {
      intent: "research",
      link,
      text: "Tell me the topic you want to explore (for example “research remote onboarding”) and I will outline the angles to investigate. To get insights from a specific article, paste its text into the AI Research Assistant.",
    };
  }
  const result = buildResearch({ topic, text: "" });
  return {
    intent: "research",
    link,
    text: `${result.overview}\n\nAngles to investigate\n${result.insights.map((i) => `• ${i}`).join("\n")}\n\nNext steps\n${result.recommendations
      .slice(0, 3)
      .map((r) => `• ${r}`)
      .join("\n")}`,
  };
}

/** Produces a simulated assistant reply using keyword matching and the local tool logic. */
export function replyTo(message: string): ChatReply {
  const intent = detectIntent(message);
  switch (intent) {
    case "email":
      return emailReply(message);
    case "meeting":
      return meetingReply(message);
    case "planning":
      return planningReply(message);
    case "research":
      return researchReply(message);
    case "greeting":
      return {
        intent,
        text: "Hello! I'm a simulated workplace assistant running entirely in your browser. I can help you draft emails, summarise meeting notes, plan your tasks or structure a research topic. What would you like to work on?",
      };
    case "thanks":
      return { intent, text: "You're welcome! Remember to review anything I produce before using it at work. Is there anything else you'd like help with?" };
    case "help":
      return {
        intent,
        text: "Here is what I can do in this demo:\n\n• Emails — “Write a formal email to Priya about the Q3 report deadline”\n• Meetings — “Summarize these notes: …”\n• Planning — “Plan my day: task one, task two, task three”\n• Research — “Help me research hybrid work”\n\nMy replies are generated locally from templates, not by a live AI model.",
      };
    default:
      return {
        intent,
        text: `I'm a simulated assistant focused on workplace tasks, so I can't give a real answer to “${stripEnd(message).slice(0, 120)}”. Try asking me to write an email, summarise meeting notes, plan your tasks or outline a research topic — or pick one of the suggested prompts.`,
      };
  }
}
