import { createFileRoute } from "@tanstack/react-router";
import { MailOpen, RefreshCw } from "lucide-react";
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
  Segmented,
  SimulatedBadge,
  ToolHeader,
  useSimulatedRun,
} from "@/components/tool-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { EMAIL_SAMPLE, generateEmail, TONES, type Tone } from "@/lib/email";
import { promptTemplates } from "@/lib/prompts";
import { getTool } from "@/lib/tools";

export const Route = createFileRoute("/email")({
  head: () => ({
    meta: [
      { title: "Smart Email Generator – AI Workplace Productivity Assistant" },
      { name: "description", content: "Draft a formal, friendly or persuasive workplace email from a few key details." },
      { property: "og:title", content: "Smart Email Generator" },
      { property: "og:description", content: "Draft a formal, friendly or persuasive workplace email from a few key details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EmailPage,
});

interface EmailState {
  recipient: string;
  purpose: string;
  details: string;
  tone: Tone;
  variant: number;
  subject: string;
  body: string;
  generated: boolean;
}

const INITIAL: EmailState = {
  recipient: "",
  purpose: "",
  details: "",
  tone: "Formal",
  variant: 0,
  subject: "",
  body: "",
  generated: false,
};

type Errors = Partial<Record<"recipient" | "purpose" | "details", string>>;

function EmailPage() {
  const tool = getTool("email");
  const [state, setState] = useLocalStorage<EmailState>("awpa:email", INITIAL);
  const [errors, setErrors] = useState<Errors>({});
  const { loading, run } = useSimulatedRun();
  const set = (patch: Partial<EmailState>) => setState((prev) => ({ ...prev, ...patch }));

  const validate = (): boolean => {
    const next: Errors = {};
    if (state.recipient.trim().length < 2) next.recipient = "Enter who the email is for.";
    if (state.purpose.trim().length < 5) next.purpose = "Describe the purpose in a few words (at least 5 characters).";
    if (state.details.trim().length < 5) next.details = "Add at least one key detail to include.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const generate = (variant: number) => {
    if (!validate()) return;
    run(() => {
      const email = generateEmail(state, variant);
      set({ ...email, variant, generated: true });
    });
  };

  const fullEmail = `Subject: ${state.subject}\n\n${state.body}`;

  return (
    <PageContainer>
      <ToolHeader
        tool={tool}
        onSample={() => {
          setErrors({});
          set({ ...EMAIL_SAMPLE });
        }}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Email details" description="Tell the assistant who you are writing to and why.">
          <form
            className="flex flex-1 flex-col gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              generate(0);
            }}
          >
            <div>
              <Label htmlFor="recipient">Recipient</Label>
              <Input
                id="recipient"
                className={`mt-1.5 ${fieldClass}`}
                placeholder="e.g. Priya Nair or the finance team"
                maxLength={80}
                value={state.recipient}
                aria-invalid={!!errors.recipient}
                onChange={(e) => set({ recipient: e.target.value })}
              />
              <FieldError message={errors.recipient} />
            </div>
            <div>
              <Label htmlFor="purpose">Purpose</Label>
              <Input
                id="purpose"
                className={`mt-1.5 ${fieldClass}`}
                placeholder="e.g. Request an extension for the Q3 report"
                maxLength={160}
                value={state.purpose}
                aria-invalid={!!errors.purpose}
                onChange={(e) => set({ purpose: e.target.value })}
              />
              <FieldError message={errors.purpose} />
            </div>
            <div>
              <Label htmlFor="details">Key details</Label>
              <Textarea
                id="details"
                className={`mt-1.5 min-h-32 ${fieldClass}`}
                placeholder="One detail per line: dates, numbers, context, what you need…"
                maxLength={1200}
                value={state.details}
                aria-invalid={!!errors.details}
                onChange={(e) => set({ details: e.target.value })}
              />
              <FieldError message={errors.details} />
            </div>
            <div>
              <p className="mb-1.5 text-sm font-medium text-foreground">Tone</p>
              <Segmented label="Tone" value={state.tone} options={TONES} onChange={(tone) => set({ tone })} />
            </div>
            <div className="mt-auto pt-2">
              <GenerateButton loading={loading} loadingLabel="Generating email…" onClick={() => generate(0)}>
                Generate Email
              </GenerateButton>
            </div>
          </form>
        </Panel>

        <Panel
          title="Generated email"
          description="Edit anything before you copy it."
          action={state.generated && !loading ? <SimulatedBadge /> : undefined}
        >
          {loading ? (
            <Generating label="Composing your email from the template…" />
          ) : state.generated ? (
            <div className="animate-fade-up flex flex-1 flex-col gap-4">
              <div>
                <Label htmlFor="subject" className="text-xs font-semibold tracking-wide text-accent-foreground uppercase">
                  Subject
                </Label>
                <Input
                  id="subject"
                  className={`mt-1.5 font-medium ${fieldClass}`}
                  value={state.subject}
                  onChange={(e) => set({ subject: e.target.value })}
                />
              </div>
              <EditableSection label="Email body" value={state.body} onChange={(body) => set({ body })} minRows={12} />
              <div className="flex flex-wrap gap-2">
                <CopyButton text={fullEmail} />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => generate(state.variant + 1)}
                >
                  <RefreshCw /> Regenerate
                </Button>
                <SaveButton tool="email" title={state.subject || "Email draft"} content={fullEmail} />
              </div>
            </div>
          ) : (
            <EmptyOutput
              icon={MailOpen}
              title="Your email will appear here"
              hint="Fill in the details on the left, or load the sample, then choose Generate Email."
            />
          )}
        </Panel>
      </div>

      <PromptDetails prompt={promptTemplates.email(state)} />
      <Disclaimer />
    </PageContainer>
  );
}
