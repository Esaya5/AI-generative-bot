import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bookmark, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { CopyButton, Disclaimer, PageContainer } from "@/components/tool-shell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useSaved } from "@/hooks/use-saved";
import { getTool } from "@/lib/tools";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/saved")({
  head: () => ({
    meta: [
      { title: "Saved Outputs – AI Workplace Productivity Assistant" },
      { name: "description", content: "Outputs you saved from the tools, stored only in this browser." },
      { property: "og:title", content: "Saved Outputs" },
      { property: "og:description", content: "Outputs you saved from the tools, stored only in this browser." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SavedPage,
});

function SavedPage() {
  const { items, remove, clear, ready } = useSaved();

  return (
    <PageContainer className="max-w-4xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <Bookmark className="size-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-foreground sm:text-[1.7rem]">Saved Outputs</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Simulated outputs you chose to keep. They are stored only in this browser.
            </p>
          </div>
        </div>
        {items.length > 0 && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="shrink-0 self-start rounded-full sm:self-center">
                <Trash2 /> Clear all
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete all saved outputs?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes all {items.length} saved item{items.length === 1 ? "" : "s"} from this browser. It cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    clear();
                    toast.success("Saved outputs cleared");
                  }}
                >
                  Delete all
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {!ready ? (
        <div className="space-y-4" role="status" aria-label="Loading saved outputs">
          {[0, 1].map((i) => (
            <div key={i} className="surface h-36 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="surface flex flex-col items-center px-6 py-16 text-center">
          <span className="mb-3 inline-flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <Bookmark className="size-6" aria-hidden />
          </span>
          <p className="font-display text-lg font-semibold text-foreground">Nothing saved yet</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Generate something in any tool and choose “Save” to keep it here for later.
          </p>
          <Button asChild className="bg-gradient-primary mt-5 rounded-xl font-semibold hover:brightness-110">
            <Link to="/email">
              Try the Email Generator <ArrowRight />
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((item) => {
            const tool = getTool(item.tool);
            return (
              <li key={item.id} className="surface animate-fade-up p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-xl", tool.tint)}>
                      <tool.icon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-foreground">{item.title}</h2>
                      <p className="text-xs text-muted-foreground">
                        {tool.title} · {new Date(item.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} · Simulated AI output
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <CopyButton text={item.content} />
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full hover:text-destructive"
                      onClick={() => {
                        remove(item.id);
                        toast.success("Removed from saved outputs");
                      }}
                    >
                      <Trash2 /> Delete
                    </Button>
                  </div>
                </div>
                <pre className="mt-4 max-h-72 overflow-auto rounded-xl bg-muted/60 p-4 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap text-foreground">
                  {item.content}
                </pre>
              </li>
            );
          })}
        </ul>
      )}

      <Disclaimer />
    </PageContainer>
  );
}
