// Small text helpers shared by the local (simulated) generators.

const STOPWORDS = new Set(
  `about above after again against also although always among another because been before being below between both
  could does doing down during each either else ever every from further have having here hers herself himself
  into itself just like made make many might more most much must myself need never only other ought ours ourselves
  over same shall should since some such than that their theirs them themselves then there these they this those
  through under until upon very want were what when where which while whom whose will with within without would
  your yours yourself yourselves said says also still even well back been next last week today team meeting
  going around really things thing something anything across however therefore already able`
    .split(/\s+/)
    .filter(Boolean),
);

export function splitSentences(text: string): string[] {
  return text
    .replace(/\r/g, "")
    .split(/\n+/)
    .flatMap((line) => {
      const cleaned = line.replace(/^\s*(?:[-*•–]|\[[ x]?\]|\d+[.)])\s*/i, "").trim();
      if (!cleaned) return [];
      return cleaned
        .split(/(?<=[.!?])\s+(?=[A-Z0-9"'([])/)
        .map((s) => s.trim())
        .filter((s) => s.length > 2);
    });
}

export function words(text: string): string[] {
  return (text.toLowerCase().match(/[a-z][a-z'-]{3,}/g) ?? []).filter((w) => !STOPWORDS.has(w));
}

export function keywordCounts(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const w of words(text)) counts.set(w, (counts.get(w) ?? 0) + 1);
  return counts;
}

export function topKeywords(text: string, limit = 5): string[] {
  return [...keywordCounts(text).entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, limit)
    .map(([w]) => w);
}

/** Picks the highest-scoring sentences (by keyword frequency) and returns them in original order. */
export function topSentences(sentences: string[], limit: number): string[] {
  const counts = keywordCounts(sentences.join(" "));
  const scored = sentences.map((sentence, index) => {
    const ws = words(sentence);
    const score = ws.reduce((sum, w) => sum + (counts.get(w) ?? 0), 0) / Math.sqrt(ws.length || 1);
    return { sentence, index, score };
  });
  return scored
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .sort((a, b) => a.index - b.index)
    .map((s) => s.sentence);
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function lowerFirst(text: string): string {
  // Keep acronyms and proper nouns such as "Q3" or "API" intact.
  if (/^[A-Z][A-Z0-9]/.test(text)) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export function stripEnd(text: string): string {
  return text.trim().replace(/[.!?,;:\s]+$/, "");
}

export function endSentence(text: string): string {
  const t = text.trim();
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

export function pick<T>(options: readonly T[], variant: number, fallback: T): T {
  if (options.length === 0) return fallback;
  return options[Math.abs(variant) % options.length] ?? fallback;
}

export function formatTime(totalMinutes: number): string {
  const m = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${suffix}`;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
