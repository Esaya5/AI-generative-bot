import { CalendarCheck, FileSearch, Mail, MessagesSquare, NotebookPen, type LucideIcon } from "lucide-react";

export interface ToolInfo {
  id: "email" | "meetings" | "planner" | "research" | "chat";
  title: string;
  short: string;
  description: string;
  url: "/email" | "/meetings" | "/planner" | "/research" | "/chat";
  icon: LucideIcon;
  tint: string;
}

export const TOOLS: readonly ToolInfo[] = [
  {
    id: "email",
    title: "Smart Email Generator",
    short: "Email Generator",
    description: "Turn a recipient, a purpose and a few key details into a polished email in the tone you choose.",
    url: "/email",
    icon: Mail,
    tint: "bg-chart-1/12 text-chart-1",
  },
  {
    id: "meetings",
    title: "Meeting Notes Summarizer",
    short: "Meeting Summarizer",
    description: "Paste raw notes and get a clear summary with decisions, action items and deadlines pulled out.",
    url: "/meetings",
    icon: NotebookPen,
    tint: "bg-chart-2/12 text-chart-2",
  },
  {
    id: "planner",
    title: "AI Task Planner",
    short: "Task Planner",
    description: "List your tasks, priorities and available time to get a daily or weekly schedule in time blocks.",
    url: "/planner",
    icon: CalendarCheck,
    tint: "bg-chart-3/12 text-chart-3",
  },
  {
    id: "research",
    title: "AI Research Assistant",
    short: "Research Assistant",
    description: "Enter a topic or paste an article to get an overview, key insights and practical recommendations.",
    url: "/research",
    icon: FileSearch,
    tint: "bg-chart-4/12 text-chart-4",
  },
  {
    id: "chat",
    title: "AI Chatbot Interface",
    short: "Chatbot",
    description: "Chat about emails, meetings, planning and research with suggested prompts to get you started.",
    url: "/chat",
    icon: MessagesSquare,
    tint: "bg-chart-5/12 text-chart-5",
  },
];

export function getTool(id: ToolInfo["id"]): ToolInfo {
  const tool = TOOLS.find((t) => t.id === id);
  if (!tool) throw new Error(`Unknown tool: ${id}`);
  return tool;
}

export const DISCLAIMER =
  "AI-generated content may contain inaccuracies. Review outputs before using them professionally. Avoid entering sensitive or confidential information.";
