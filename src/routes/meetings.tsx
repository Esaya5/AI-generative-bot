import { createFileRoute } from "@tanstack/react-router";
import { ClipboardList } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { MEETING_SAMPLE, summarizeMeeting } from "@/lib/meeting";
import { promptTemplates } from "@/lib/prompts";
import { splitSentences } from "@/lib/text";
import { getTool } from "@/lib/tools";

export const Route = createFileRoute("/meetings")({
  head: () => ({
    meta: [
      { title: "Meeting Notes Summarizer – AI Workplace Productivity Assistant" },
      { name: "description", content: "Turn raw meeting notes into a summary, decisions, action items and deadlines." },
      { property: "og:title", content: "Meeting Notes Summarizer" },
      { property: "og:description", content: "Turn raw meeting notes into a summary, decisions, action items and deadlines." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MeetingsPage,
});

const SECTIONS = [
  { key: "summary", label: "Summary" },
  { key: "decisions", label: "Decisions" },
  { key: "actions", label: "Action Items" },
  { key: "deadlines", label: "Deadlines" },
] as const;

type SectionKey = (typeof SECTIONS)[number]["key"];
type Result = Record<SectionKey, string>;

interface MeetingState {
  notes: string;
  result: Result | null;
}

const NONE = "None identified in the notes.";
const toList = (items: string[]) => (items.length ? items.map((i) => `• ${i}`).join("\n") : NONE);

function MeetingsPage() {
  const tool = getTool("meetings");
  const [state, setState] = useLocalStorage<MeetingState>("awpa:meetings", { notes: "", result: null });
  const [error, setError] = useState<string>();
  const { loading, run } = useSimulatedRun();

  const summarize = () => {
    if (splitSentences(state.notes).length < 2 || state.notes.trim().length < 40) {
      setError("Paste at least two sentences of meeting notes so there is something to summarise.");
      return;
    }
    setError(undefined);
    run(() => {
      const r = summarizeMeeting(state.notes);
      setState((prev) => ({
        ...prev,
        result: {
          summary: r.summary,
          decisions: toList(r.decisions),
          actions: toList(r.actions),
          deadlines: toList(r.deadlines),
        },
      }));
    });
  };

  const result = state.result;
  const fullText = result ? SECTIONS.map((s) => `${s.label.toUpperCase()}\n${result[s.key]}`).join("\n\n") : "";
  const wordCount = state.notes.trim() ? state.notes.trim().split(/\s+/).length : 0;

  return (
    <PageContainer>
      <ToolHeader
        tool={tool}
        onSample={() => {
          setError(undefined);
          setState((prev) => ({ ...prev, notes: MEETING_SAMPLE }));
        }}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Meeting notes" description="Paste your raw notes. Names and dates help the extraction.">
          <Label htmlFor="notes" className="sr-only">
            Meeting notes
          </Label>
          <Textarea
            id="notes"
            className={`min-h-80 flex-1 leading-relaxed ${fieldClass}`}
            placeholder={"Paste notes here, for example:\n\nWe agreed to launch on Monday.\nLena will draft the survey by Friday.\nOmar needs to book the room."}
            maxLength={8000}
            value={state.notes}
            aria-invalid={!!error}
            onChange={(e) => setState((prev) => ({ ...prev, notes: e.target.value }))}
          />
          <div className="mt-1.5 flex items-start justify-between gap-3">
            <FieldError message={error} />
            <p className="ml-auto shrink-0 text-xs text-muted-foreground">{wordCount} words</p>
          </div>
          <div className="pt-3">
            <GenerateButton loading={loading} loadingLabel="Summarizing…" onClick={summarize}>
              Summarize
            </GenerateButton>
          </div>
        </Panel>

        <Panel
          title="Structured summary"
          description="Each section is editable."
          action={result && !loading ? <SimulatedBadge /> : undefined}
        >
          {loading ? (
            <Generating label="Reading your notes and extracting key points…" />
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
              <div className="flex flex-wrap gap-2">
                <CopyButton text={fullText} />
                <SaveButton tool="meetings" title="Meeting summary" content={fullText} />
              </div>
            </div>
          ) : (
            <EmptyOutput
              icon={ClipboardList}
              title="No summary yet"
              hint="Paste your notes on the left, or load the sample, then choose Summarize."
            />
          )}
        </Panel>
      </div>

      <PromptDetails prompt={promptTemplates.meeting(state.notes)} />
      <Disclaimer />
    </PageContainer>
  );
}
