import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bookmark, CheckCircle2, MessagesSquare, PencilLine, ShieldAlert, Sparkles } from "lucide-react";

import { PageContainer } from "@/components/tool-shell";
import { Button } from "@/components/ui/button";
import { DISCLAIMER, TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Workplace Productivity Assistant – Dashboard" },
      {
        name: "description",
        content:
          "Your intelligent workspace for everyday productivity: draft emails, summarise meetings, plan tasks, structure research and chat.",
      },
      { property: "og:title", content: "AI Workplace Productivity Assistant" },
      { property: "og:description", content: "Your intelligent workspace for everyday productivity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const STEPS = [
  {
    title: "Pick a tool",
    text: "Choose one of the five tools above or from the menu.",
  },
  {
    title: "Add your details or load a sample",
    text: "Every tool has a “Load sample” button so you can try it instantly.",
  },
  {
    title: "Generate, edit and copy",
    text: "Review the simulated output, edit it in place, then copy or save it.",
  },
];

const PROMPT_ELEMENTS = ["Role", "Task", "User context", "Constraints", "Desired output format"];

function Dashboard() {
  return (
    <PageContainer>
      <section className="bg-gradient-soft relative overflow-hidden rounded-3xl border border-border px-6 py-9 shadow-card sm:px-10 sm:py-12">
        <div aria-hidden className="bg-gradient-primary absolute -top-24 -right-16 size-72 rounded-full opacity-15 blur-3xl" />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-card/70 px-3 py-1 text-xs font-semibold text-accent-foreground">
            <Sparkles className="size-3.5" aria-hidden /> Welcome to your workspace
          </span>
          <h1 className="mt-4 text-3xl leading-tight font-extrabold text-foreground sm:text-4xl lg:text-[2.75rem]">
            AI Workplace Productivity Assistant
          </h1>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">
            Your intelligent workspace for everyday productivity.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-gradient-primary rounded-xl font-semibold shadow-card hover:brightness-110">
              <Link to="/email">
                Write an email <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-xl bg-card font-semibold">
              <Link to="/chat">
                <MessagesSquare /> Open the chatbot
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section aria-labelledby="tools-heading" className="mt-10">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 id="tools-heading" className="text-xl font-bold text-foreground">
              Your tools
            </h2>
            <p className="text-sm text-muted-foreground">Five focused helpers for everyday workplace tasks.</p>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {TOOLS.map((tool) => (
            <article
              key={tool.id}
              className="surface group flex flex-col p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevated"
            >
              <span className={cn("inline-flex size-12 items-center justify-center rounded-2xl", tool.tint)}>
                <tool.icon className="size-6" aria-hidden />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-foreground">{tool.title}</h3>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">{tool.description}</p>
              <Button asChild variant="secondary" className="mt-5 w-full justify-between rounded-xl font-semibold">
                <Link to={tool.url} aria-label={`Open Tool: ${tool.title}`}>
                  Open Tool
                  <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
            </article>
          ))}
          <article className="flex flex-col rounded-[calc(var(--radius)+4px)] border border-dashed border-primary/30 bg-accent/40 p-6">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-card text-accent-foreground shadow-card">
              <Bookmark className="size-6" aria-hidden />
            </span>
            <h3 className="mt-4 text-lg font-semibold text-foreground">Saved Outputs</h3>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
              Anything you save from a tool is kept in this browser so you can come back to it later.
            </p>
            <Button asChild variant="outline" className="mt-5 w-full justify-between rounded-xl bg-card font-semibold">
              <Link to="/saved">
                View saved outputs <ArrowRight />
              </Link>
            </Button>
          </article>
        </div>
      </section>

      <div className="mt-10 grid gap-5 lg:grid-cols-5">
        <section aria-labelledby="quick-start-heading" className="surface p-6 lg:col-span-3">
          <h2 id="quick-start-heading" className="text-xl font-bold text-foreground">
            Quick start
          </h2>
          <p className="text-sm text-muted-foreground">Get your first result in under a minute.</p>
          <ol className="mt-5 space-y-4">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="bg-gradient-primary inline-flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-primary-foreground">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-foreground">{step.title}</p>
                  <p className="text-sm text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-6 rounded-xl bg-muted p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <PencilLine className="size-4 text-accent-foreground" aria-hidden /> Structured prompts, made visible
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Every tool builds its request from five elements. Open “Prompt Details” on any tool to see them.
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {PROMPT_ELEMENTS.map((element) => (
                <li
                  key={element}
                  className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-accent-foreground"
                >
                  {element}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="responsible-heading"
          className="flex flex-col rounded-[calc(var(--radius)+4px)] border border-warning/30 bg-warning/8 p-6 lg:col-span-2"
        >
          <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-card text-warning shadow-card">
            <ShieldAlert className="size-5" aria-hidden />
          </span>
          <h2 id="responsible-heading" className="mt-4 text-xl font-bold text-foreground">
            Responsible AI notice
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-foreground">{DISCLAIMER}</p>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            {[
              "This is a demonstration. Outputs are simulated locally from templates and your own inputs, not produced by a live AI model.",
              "Nothing you type leaves your browser. Saved items are stored only on this device.",
              "The research tool never invents sources or citations.",
            ].map((point) => (
              <li key={point} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PageContainer>
  );
}
