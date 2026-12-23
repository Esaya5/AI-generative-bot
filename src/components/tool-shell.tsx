import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  Copy,
  FlaskConical,
  Loader2,
  ShieldAlert,
  Sparkles,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useSaved } from "@/hooks/use-saved";
import { renderPrompt, type StructuredPrompt } from "@/lib/prompts";
import { DISCLAIMER, type ToolInfo } from "@/lib/tools";
import { cn } from "@/lib/utils";

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Runs a local generator after a short delay so the loading state is visible. */
export function useSimulatedRun(delay = 800) {
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const run = (work: () => void) => {
    if (timer.current) clearTimeout(timer.current);
    setLoading(true);
    timer.current = setTimeout(() => {
      work();
      setLoading(false);
    }, delay);
  };
  return { loading, run };
}

export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8", className)}>{children}</div>;
}

export function ToolHeader({ tool, onSample }: { tool: ToolInfo; onSample: () => void }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-4">
        <span className={cn("inline-flex size-12 shrink-0 items-center justify-center rounded-2xl", tool.tint)}>
          <tool.icon className="size-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-foreground sm:text-[1.7rem]">{tool.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{tool.description}</p>
        </div>
      </div>
      <Button variant="outline" onClick={onSample} className="shrink-0 self-start rounded-full sm:self-center">
        <FlaskConical /> Load sample
      </Button>
    </div>
  );
}

export function SimulatedBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-accent px-2.5 py-1 text-[11px] font-semibold tracking-wide text-accent-foreground uppercase",
        className,
      )}
    >
      <Sparkles className="size-3" aria-hidden /> Simulated AI output
    </span>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("surface flex flex-col p-5 sm:p-6", className)}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function FieldError({ message }: { message?: string | undefined }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

export function EmptyOutput({ icon: Icon, title, hint }: { icon: LucideIcon; title: string; hint: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/50 px-6 py-12 text-center">
      <span className="mb-3 inline-flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{hint}</p>
    </div>
  );
}

export function Generating({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-1 flex-col gap-3 py-2">
      <p className="flex items-center gap-2 text-sm font-medium text-accent-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden /> {label}
      </p>
      {[92, 100, 78, 96, 64].map((w, i) => (
        <div key={i} className="h-3.5 animate-pulse rounded-full bg-accent" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

export function GenerateButton({
  loading,
  children,
  loadingLabel,
  onClick,
}: {
  loading: boolean;
  children: ReactNode;
  loadingLabel: string;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={loading}
      size="lg"
      className="bg-gradient-primary w-full rounded-xl font-semibold shadow-card transition-all hover:shadow-elevated hover:brightness-110 sm:w-auto"
    >
      {loading ? <Loader2 className="animate-spin" /> : <Wand2 />}
      {loading ? loadingLabel : children}
    </Button>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const onCopy = async () => {
    const ok = await copyText(text);
    if (!ok) {
      toast.error("Could not copy. Select the text and copy it manually.");
      return;
    }
    toast.success("Copied to clipboard");
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button type="button" variant="outline" size="sm" onClick={onCopy} className="rounded-full">
      {copied ? <Check className="text-success" /> : <Copy />}
      {copied ? "Copied" : label}
    </Button>
  );
}

export function SaveButton({ tool, title, content }: { tool: ToolInfo["id"]; title: string; content: string }) {
  const { add } = useSaved();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="rounded-full"
      onClick={() => {
        add({ tool, title, content });
        toast.success("Saved to Saved Outputs");
      }}
    >
      <BookmarkPlus /> Save
    </Button>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex w-full rounded-xl bg-muted p-1 sm:w-auto">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          onClick={() => onChange(option)}
          className={cn(
            "flex-1 cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium transition-all outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:flex-none",
            value === option
              ? "bg-card text-accent-foreground shadow-card"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

const PROMPT_PARTS = [
  { key: "role", label: "Role" },
  { key: "task", label: "Task" },
  { key: "context", label: "User context" },
  { key: "constraints", label: "Constraints" },
  { key: "format", label: "Desired output format" },
] as const;

export function PromptDetails({ prompt }: { prompt: StructuredPrompt }) {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="surface mt-6 overflow-hidden">
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left outline-hidden transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring sm:px-6">
        <span className="min-w-0">
          <span className="block font-display text-base font-semibold text-foreground">Prompt Details</span>
          <span className="block text-sm text-muted-foreground">
            The structured prompt built from your inputs, shown for learning and assessment.
          </span>
        </span>
        <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="border-t border-border px-5 py-5 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              This prompt is not sent anywhere. It shows how a request to an AI model would be structured.
            </p>
            <CopyButton text={renderPrompt(prompt)} label="Copy prompt" />
          </div>
          <dl className="grid gap-3 md:grid-cols-2">
            {PROMPT_PARTS.map(({ key, label }, index) => (
              <div
                key={key}
                className={cn("rounded-xl border border-border bg-muted/50 p-4", key === "context" && "md:col-span-2")}
              >
                <dt className="mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wide text-accent-foreground uppercase">
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-accent text-[10px]">
                    {index + 1}
                  </span>
                  {label}
                </dt>
                <dd className="text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground">
                  {key === "constraints" ? (
                    <ul className="list-disc space-y-1 pl-4">
                      {prompt.constraints.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  ) : (
                    prompt[key]
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function Disclaimer({ className }: { className?: string }) {
  return (
    <aside
      aria-label="Responsible AI notice"
      className={cn(
        "mt-6 flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/8 px-4 py-3 text-sm text-foreground",
        className,
      )}
    >
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      <p className="leading-relaxed">{DISCLAIMER}</p>
    </aside>
  );
}

/** A labelled, editable block of generated text. */
export function EditableSection({
  label,
  value,
  onChange,
  minRows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  minRows?: number;
}) {
  const id = `section-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold tracking-wide text-accent-foreground uppercase">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={Math.max(minRows, value.split("\n").length)}
        className="field-sizing-content w-full resize-y rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm leading-relaxed text-foreground outline-hidden transition-shadow focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25"
      />
    </div>
  );
}

export const fieldClass =
  "rounded-xl border-input bg-card focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25";
