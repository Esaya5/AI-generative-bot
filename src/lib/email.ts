import { capitalize, endSentence, lowerFirst, pick, stripEnd } from "./text";

export const TONES = ["Formal", "Friendly", "Persuasive"] as const;
export type Tone = (typeof TONES)[number];

export interface EmailInput {
  recipient: string;
  purpose: string;
  details: string;
  tone: Tone;
}

export interface EmailOutput {
  subject: string;
  body: string;
}

const ACTION_VERBS =
  /^(request|ask|follow|schedule|invite|thank|confirm|share|propose|apologi[sz]e|announce|remind|update|introduce|discuss|inform|check|send|provide|get|arrange|book|cancel|reschedule|pitch|offer|apply|welcome|congratulate|report|clarify|submit|notify|seek|set|organi[sz]e|present|explain|decline|accept|give|obtain|review|plan|let|express|recommend|suggest|secure)\b/i;

function detailItems(details: string): string[] {
  return details
    .split(/\n+|;\s*/)
    .map((d) => d.replace(/^\s*[-*•]\s*/, "").trim())
    .filter(Boolean);
}

function greetingName(recipient: string, tone: Tone): string {
  const name = recipient.trim();
  if (tone === "Formal") return name;
  const parts = name.split(/\s+/);
  const first = parts[0] ?? name;
  const looksLikePerson =
    parts.length <= 3 && /^[A-Z]/.test(first) && !/^(Mr|Mrs|Ms|Dr|Prof|The|Team|HR|IT)\.?$/i.test(first);
  return looksLikePerson ? first : name;
}

const COPY: Record<
  Tone,
  {
    greeting: readonly string[];
    subject: readonly ((p: string) => string)[];
    opener: readonly ((clause: string) => string)[];
    listIntro: readonly string[];
    single: readonly ((d: string) => string)[];
    ask: readonly string[];
    close: readonly string[];
    signOff: readonly string[];
  }
> = {
  Formal: {
    greeting: ["Dear {name},"],
    subject: [(p) => p, (p) => `Regarding: ${p}`, (p) => `${p} – for your review`],
    opener: [
      (c) => `I hope this message finds you well. I am writing ${c}.`,
      (c) => `I trust you are well. I am contacting you ${c}.`,
      (c) => `Thank you for your time. I am writing ${c}.`,
    ],
    listIntro: [
      "Please find the key details below:",
      "For your reference, the relevant points are as follows:",
      "The main points for your consideration are:",
    ],
    single: [(d) => `For context, ${lowerFirst(endSentence(d))}`, (d) => `Please note the following: ${endSentence(d)}`],
    ask: [
      "I would be grateful if you could review this and let me know how you would like to proceed.",
      "Kindly confirm whether this is acceptable, or let me know if any further information is required.",
      "I would appreciate your guidance on the next steps at your earliest convenience.",
    ],
    close: [
      "Thank you for your time and consideration.",
      "Thank you in advance for your attention to this matter.",
      "I appreciate your support and look forward to your reply.",
    ],
    signOff: ["Kind regards,", "Yours sincerely,", "Best regards,"],
  },
  Friendly: {
    greeting: ["Hi {name},", "Hello {name},", "Hey {name},"],
    subject: [(p) => `Quick note: ${lowerFirst(p)}`, (p) => `${p} 🙂`, (p) => `Checking in – ${lowerFirst(p)}`],
    opener: [
      (c) => `Hope you're having a good week! I'm getting in touch ${c}.`,
      (c) => `Hope all is well on your side. Just a quick note ${c}.`,
      (c) => `Thanks for always being so responsive! I'm reaching out ${c}.`,
    ],
    listIntro: ["Here's the gist:", "A few quick details:", "Here's what you need to know:"],
    single: [(d) => `Quick bit of context: ${lowerFirst(endSentence(d))}`, (d) => `Just so you know, ${lowerFirst(endSentence(d))}`],
    ask: [
      "Let me know what you think whenever you get a moment.",
      "Does that work for you? Happy to adjust if not.",
      "Shout if you have any questions – I'm happy to jump on a quick call too.",
    ],
    close: ["Thanks so much!", "Really appreciate your help with this.", "Thanks a lot – talk soon!"],
    signOff: ["Cheers,", "All the best,", "Thanks,"],
  },
  Persuasive: {
    greeting: ["Hello {name},", "Hi {name},"],
    subject: [
      (p) => `${p}: a clear way forward`,
      (p) => `Why now is the right time: ${lowerFirst(p)}`,
      (p) => `A proposal worth five minutes – ${lowerFirst(p)}`,
    ],
    opener: [
      (c) => `I'm reaching out ${c}, because I believe it is a real opportunity for both of us.`,
      (c) => `I'd like a few minutes of your attention. I'm writing ${c}, and I think the case for acting now is strong.`,
      (c) => `I know your time is valuable, so I'll be direct: I'm writing ${c}.`,
    ],
    listIntro: [
      "Here is why this matters:",
      "Consider the following points:",
      "Three things make this worth your attention:",
    ],
    single: [
      (d) => `The key reason is simple: ${lowerFirst(endSentence(d))}`,
      (d) => `What makes this compelling: ${lowerFirst(endSentence(d))}`,
    ],
    ask: [
      "Acting on this now keeps momentum on our side and avoids delays later. Could we agree on a next step this week?",
      "I'm confident this will pay off quickly. Can I count on your support to move it forward?",
      "A short conversation is all it takes to get started. Would you be open to a 15-minute call in the next few days?",
    ],
    close: [
      "Thank you for considering this – I'm confident it is the right move.",
      "I appreciate your time and look forward to making this happen together.",
      "Thanks for giving this your attention. I'm ready to move as soon as you are.",
    ],
    signOff: ["Best regards,", "With appreciation,", "Looking forward,"],
  },
};

/** Locally builds a subject line and email body from templates. No AI model is involved. */
export function generateEmail(input: EmailInput, variant = 0): EmailOutput {
  const copy = COPY[input.tone];
  const purpose = stripEnd(input.purpose);
  const purposeLower = lowerFirst(purpose);
  const clause = ACTION_VERBS.test(purpose) ? `to ${purposeLower}` : `regarding ${purposeLower}`;
  const items = detailItems(input.details);

  const greeting = pick(copy.greeting, variant, "Hello {name},").replace(
    "{name}",
    greetingName(input.recipient, input.tone),
  );
  const subject = pick(copy.subject, variant, (p: string) => p)(capitalize(purpose));
  const opener = pick(copy.opener, variant, (c: string) => `I am writing ${c}.`)(clause);

  let detailBlock: string;
  if (items.length > 1) {
    detailBlock = `${pick(copy.listIntro, variant, "Details:")}\n${items
      .map((i) => `• ${capitalize(stripEnd(i))}`)
      .join("\n")}`;
  } else if (items[0]) {
    detailBlock = pick(copy.single, variant, (d: string) => endSentence(d))(items[0]);
  } else {
    detailBlock = "";
  }

  const body = [
    greeting,
    opener,
    detailBlock,
    pick(copy.ask, variant, ""),
    pick(copy.close, variant, ""),
    `${pick(copy.signOff, variant, "Best regards,")}\n[Your name]`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { subject, body };
}

export const EMAIL_SAMPLE: EmailInput = {
  recipient: "Priya Nair",
  purpose: "Request a one-week extension for the Q3 marketing report",
  details:
    "The regional sales data arrived four days late\nThe analysis and charts are about 70% complete\nNew proposed delivery date is Friday 18 October\nI can share a draft summary by Monday if helpful",
  tone: "Formal",
};
