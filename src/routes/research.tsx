import { createFileRoute } from "@tanstack/react-router";
import { BookOpenText } from "lucide-react";
import { useState } from "react";

import {
  CopyButton,
  Disclaimer,
  EditableSection,
  EmptyOutput,
  FieldError,
  fieldClass,
  GenerateButton,
  Generating,
  PageContainer,
  Panel,
  PromptDetails,
  SaveButton,
  SimulatedBadge,
  ToolHeader,
  useSimulatedRun,
} from "@/components/tool-shell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { promptTemplates } from "@/lib/prompts";
import { buildResearch, RESEARCH_SAMPLE } from "@/lib/research";
import { splitSentences } from "@/lib/text";
import { getTool } from "@/lib/tools";

export const Route = createFileRoute("/research")({
  head: () => ({
    meta: [
      { title: "AI Research Assistant – AI Workplace Productivity Assistant" },
      { name: "description", content: "Get an overview, key insights and recommendations from a topic or pasted article text." },
      { property: "og:title", content: "AI Research Assistant" },
      { property: "og:description", content: "Get an overview, key insights and recommendations from a topic or pasted article text." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResearchPage,
});

const SECTIONS = [
  { key: "overview", label: "Overview" },
  { key: "insights", label: "Key Insights" },
  { key: "recommendations", label: "Recommendations" },
] as const;

type Result = Record<(typeof SECTIONS)[number]["key"], string>;

interface ResearchState {
  topic: string;
  text: string;
  result: Result | null;
  basedOnText: boolean;
}

const bullets = (items: string[]) => items.map((i) => `• ${i}`).join("\n");

function ResearchPage() {
  const tool = getTool("research");
  const [state, setState] = useLocalStorage<ResearchState>("awpa:research", {
    topic: "",
    text: "",
    result: null,
    basedOnText: false,
  });
  const [error, setError] = useState<string>();
  const { loading, run } = useSimulatedRun();

  const generate = () => {
    const hasTopic = state.topic.trim().length >= 3;
    const sentenceCount = splitSentences(state.text).length;
    if (!hasTopic && !state.text.trim()) {
      setError("Enter a topic (at least 3 characters) or paste some article text.");
      return;
    }
    if (state.text.trim() && sentenceCount < 2) {
      setError("Paste at least two full sentences of article text, or clear the box to research the topic only.");
      return;
    }
    setError(undefined);
    run(() => {
      const r = buildResearch({ topic: state.topic, text: state.text });
      setState((prev) => ({
        ...prev,
        basedOnText: sentenceCount >= 2,
        result: { overview: r.overview, insights: bullets(r.insights), recommendations: bullets(r.recommendations) },
      }));
    });
  };

  const result = state.result;
  const fullText = result ? SECTIONS.map((s) => `${s.label.toUpperCase()}\n${result[s.key]}`).join("\n\n") : "";

  return (
    <PageContainer>
      <ToolHeader
        tool={tool}
        onSample={() => {
          setError(undefined);
          setState((prev) => ({ ...prev, ...RESEARCH_SAMPLE }));
        }}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="What do you want to explore?" description="Enter a topic, paste article text, or both.">
          <div className="flex flex-1 flex-col gap-4">
            <div>
              <Label htmlFor="topic">Topic</Label>
              <Input
                id="topic"
                className={`mt-1.5 ${fieldClass}`}
                placeholder="e.g. Hybrid work and team productivity"
                maxLength={140}
                value={state.topic}
                onChange={(e) => setState((prev) => ({ ...prev, topic: e.target.value }))}
              />
            </div>
            <div className="flex flex-1 flex-col">
              <Label htmlFor="article">Article text (optional)</Label>
              <Textarea
                id="article"
                className={`mt-1.5 min-h-64 flex-1 leading-relaxed ${fieldClass}`}
                placeholder="Paste the text of an article or report. Insights will be drawn only from what you paste."
                maxLength={12000}
                value={state.text}
                onChange={(e) => setState((prev) => ({ ...prev, text: e.target.value }))}
              />
              <FieldError message={error} />
            </div>
            <div>
              <GenerateButton loading={loading} loadingLabel="Analysing…" onClick={generate}>
                Generate Brief
              </GenerateButton>
            </div>
          </div>
        </Panel>

        <Panel
          title="Research brief"
          description="Each section is editable."
          action={result && !loading ? <SimulatedBadge /> : undefined}
        >
          {loading ? (
            <Generating label="Structuring your research brief…" />
          ) : result ? (
            <div className="animate-fade-up flex flex-1 flex-col gap-4">
              {SECTIONS.map((section) => (
                <EditableSection
                  key={section.key}
                  label={section.label}
                  value={result[section.key]}
                  onChange={(value) =>
                    setState((prev) => (prev.result ? { ...prev, result: { ...prev.result, [section.key]: value } } : prev))
                  }
                />
              ))}
              <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                {state.basedOnText
                  ? "Insights are sentences taken from the text you pasted. No external sources or citations were added."
                  : "No article text was provided, so this is a framework of questions, not factual findings. No sources or citations were added."}
              </p>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={fullText} />
                <SaveButton tool="research" title={state.topic.trim() || "Research brief"} content={fullText} />
              </div>
            </div>
          ) : (
            <EmptyOutput
              icon={BookOpenText}
              title="No brief yet"
              hint="Enter a topic or paste an article on the left, or load the sample, then choose Generate Brief."
            />
          )}
        </Panel>
      </div>

      <PromptDetails prompt={promptTemplates.research(state)} />
      <Disclaimer />
    </PageContainer>
  );
}
