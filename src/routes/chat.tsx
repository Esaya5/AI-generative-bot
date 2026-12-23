import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bot, SendHorizontal, Sparkles, Trash2, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { CopyButton, Disclaimer, PageContainer, PromptDetails, ToolHeader } from "@/components/tool-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { detectIntent, replyTo, SUGGESTED_PROMPTS, type ChatReply } from "@/lib/chat";
import { promptTemplates } from "@/lib/prompts";
import { uid } from "@/lib/text";
import { getTool } from "@/lib/tools";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "AI Chatbot Interface – AI Workplace Productivity Assistant" },
      { name: "description", content: "Chat with a simulated workplace assistant about emails, meetings, planning and research." },
      { property: "og:title", content: "AI Chatbot Interface" },
      { property: "og:description", content: "Chat with a simulated workplace assistant about emails, meetings, planning and research." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatPage,
});

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  link?: ChatReply["link"];
}

const SAMPLE_PROMPT = SUGGESTED_PROMPTS[0] ?? "Help me write an email";

function ChatPage() {
  const tool = getTool("chat");
  const [messages, setMessages, ready] = useLocalStorage<Message[]>("awpa:chat", []);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState<string>();
  const listRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  const send = (text: string) => {
    const content = text.trim();
    if (typing) return;
    if (!content) {
      setError("Type a message first, or pick a suggested prompt.");
      return;
    }
    setError(undefined);
    setDraft("");
    setMessages((prev) => [...prev, { id: uid(), role: "user", text: content }]);
    setTyping(true);
    timer.current = setTimeout(() => {
      const reply = replyTo(content);
      setMessages((prev) => [
        ...prev,
        { id: uid(), role: "assistant", text: reply.text, ...(reply.link ? { link: reply.link } : {}) },
      ]);
      setTyping(false);
    }, 900);
  };

  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.text ?? draft;
  const prompt = promptTemplates.chat(
    lastUser,
    lastUser.trim() ? detectIntent(lastUser) : "not detected yet",
    Math.max(0, messages.length - 1),
  );

  return (
    <PageContainer>
      <ToolHeader tool={tool} onSample={() => setDraft(SAMPLE_PROMPT)} />

      <section className="surface flex h-[min(42rem,calc(100dvh-15rem))] min-h-112 flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="bg-gradient-primary inline-flex size-9 shrink-0 items-center justify-center rounded-full text-primary-foreground">
              <Bot className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">Workplace Assistant</p>
              <p className="truncate text-xs text-muted-foreground">Simulated replies · generated locally</p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={messages.length === 0 || typing}
            onClick={() => setMessages([])}
            className="shrink-0 text-muted-foreground"
          >
            <Trash2 /> Clear chat
          </Button>
        </div>

        <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5" aria-live="polite">
          {ready && messages.length === 0 && !typing && (
            <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center text-center">
              <span className="mb-3 inline-flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Sparkles className="size-5" aria-hidden />
              </span>
              <p className="font-display text-lg font-semibold text-foreground">How can I help with your work today?</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Ask about emails, meetings, planning or research – or start with a suggestion.
              </p>
              <div className="mt-5 grid w-full gap-2 sm:grid-cols-2">
                {SUGGESTED_PROMPTS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(suggestion)}
                    className="cursor-pointer rounded-xl border border-border bg-card px-3.5 py-3 text-left text-sm text-foreground transition-all outline-hidden hover:border-primary/40 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="line-clamp-3">{suggestion}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => {
            const isUser = message.role === "user";
            return (
              <div key={message.id} className={cn("animate-fade-up flex gap-2.5", isUser && "flex-row-reverse")}>
                <span
                  className={cn(
                    "mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full",
                    isUser ? "bg-accent text-accent-foreground" : "bg-gradient-primary text-primary-foreground",
                  )}
                >
                  {isUser ? <User className="size-4" aria-hidden /> : <Bot className="size-4" aria-hidden />}
                </span>
                <div className={cn("flex max-w-[85%] min-w-0 flex-col gap-1.5 sm:max-w-[75%]", isUser && "items-end")}>
                  <div
                    className={cn(
                      "rounded-2xl px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap",
                      isUser
                        ? "bg-gradient-primary rounded-tr-md text-primary-foreground"
                        : "rounded-tl-md border border-border bg-muted/60 text-foreground",
                    )}
                  >
                    {message.text}
                  </div>
                  {!isUser && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-medium text-muted-foreground">Simulated AI output</span>
                      <CopyButton text={message.text} />
                      {message.link && (
                        <Button asChild variant="secondary" size="sm" className="rounded-full">
                          <Link to={message.link.to}>
                            {message.link.label} <ArrowRight />
                          </Link>
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {typing && (
            <div className="flex gap-2.5" role="status" aria-label="Assistant is typing">
              <span className="bg-gradient-primary mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-primary-foreground">
                <Bot className="size-4" aria-hidden />
              </span>
              <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-border bg-muted/60 px-4 py-3.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="typing-dot size-1.5 rounded-full bg-accent-foreground"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {messages.length > 0 && (
          <div className="flex gap-2 overflow-x-auto border-t border-border px-4 py-2.5 sm:px-5">
            {SUGGESTED_PROMPTS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                disabled={typing}
                onClick={() => send(suggestion)}
                title={suggestion}
                className="max-w-56 shrink-0 cursor-pointer truncate rounded-full border border-border bg-card px-3 py-1 text-xs text-accent-foreground transition-colors outline-hidden hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        <form
          className="border-t border-border bg-card p-3 sm:p-4"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <div className="flex items-end gap-2">
            <Textarea
              aria-label="Message"
              rows={1}
              maxLength={2000}
              placeholder="Ask about an email, meeting, plan or research topic…"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                if (error) setError(undefined);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(draft);
                }
              }}
              className="field-sizing-content max-h-36 min-h-11 flex-1 resize-none rounded-xl border-input bg-card py-2.5 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25"
            />
            <Button
              type="submit"
              disabled={typing}
              className="bg-gradient-primary h-11 shrink-0 rounded-xl px-4 font-semibold hover:brightness-110"
            >
              <SendHorizontal /> <span className="hidden sm:inline">Send</span>
              <span className="sr-only sm:hidden">Send</span>
            </Button>
          </div>
          {error ? (
            <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
              {error}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-muted-foreground">Press Enter to send, Shift + Enter for a new line.</p>
          )}
        </form>
      </section>

      <PromptDetails prompt={prompt} />
      <Disclaimer />
    </PageContainer>
  );
}
