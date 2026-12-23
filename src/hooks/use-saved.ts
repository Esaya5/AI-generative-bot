import { useCallback } from "react";

import { uid } from "@/lib/text";
import type { ToolInfo } from "@/lib/tools";

import { useLocalStorage } from "./use-local-storage";

export interface SavedItem {
  id: string;
  tool: ToolInfo["id"];
  title: string;
  content: string;
  createdAt: number;
}

const MAX_SAVED = 50;

export function useSaved() {
  const [items, setItems, ready] = useLocalStorage<SavedItem[]>("awpa:saved", []);

  const add = useCallback(
    (item: Pick<SavedItem, "tool" | "title" | "content">) =>
      setItems((prev) => [{ ...item, id: uid(), createdAt: Date.now() }, ...prev].slice(0, MAX_SAVED)),
    [setItems],
  );
  const remove = useCallback((id: string) => setItems((prev) => prev.filter((i) => i.id !== id)), [setItems]);
  const clear = useCallback(() => setItems([]), [setItems]);

  return { items, add, remove, clear, ready };
}
