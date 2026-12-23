import { capitalize, endSentence, splitSentences, stripEnd, topSentences } from "./text";

export interface MeetingSummary {
  summary: string;
  decisions: string[];
  actions: string[];
  deadlines: string[];
}

const DECISION =
  /\b(decided|decision|agreed|approved|confirmed|resolved|concluded|finali[sz]ed|chose|chosen|selected|signed off|will go with|going with|settled on|consensus)\b/i;

const ACTION_KEYWORD =
  /\b(action items?|follow[- ]?up|to-?do|needs? to|assigned to|responsible for|is going to|are going to|owner)\b/i;

const OWNER_ANYWHERE =
  /(?:^|[\s:,(])([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s+(?:will|needs? to|should|must|is going to|agreed to|has to|is responsible for|volunteered to)\s+(.+)/;
const OWNER_START = /^(?:action(?: items?)?\s*[:–-]\s*)?([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s+to\s+([a-z].+)/;
const OWNER_LABEL = /^([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s*[:–-]\s+(.+)/;

const NOT_A_PERSON = /^(The|It|This|That|There|These|Those|He|She|Next|Our|Their|If|When|Then|So|And|But|Also|Action|Decision|Deadline|Note|Notes|Agenda|Summary|Attendees|Budget|Launch|Release|Project)$/;
const GROUP = /^(We|They|Everyone|Team|All|Us)$/;

const DATE_WORD =
  "(?:(?:next|this)\\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month|quarter)|tomorrow|today|tonight|eod|eow|cob|end of (?:the )?(?:day|week|month|quarter|year)|(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?)?(?:jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\\.?(?:\\s+\\d{1,2}(?:st|nd|rd|th)?)?(?:,?\\s+\\d{4})?|\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?";
const DEADLINE = new RegExp(
  `\\b(?:by|before|due(?:\\s+on|\\s+by)?|until|no later than|on|deadline(?:\\s+is|\\s+of|:)?)\\s+(?:the\\s+)?(${DATE_WORD})\\b`,
  "i",
);

function findAction(sentence: string): string | null {
  const stripped = sentence.replace(/^action(?: items?)?\s*[:–-]\s*/i, "");
  const match = OWNER_START.exec(sentence) ?? OWNER_ANYWHERE.exec(sentence);
  if (match) {
    const owner = match[1] ?? "";
    const task = match[2] ?? "";
    const firstWord = owner.split(" ")[0] ?? owner;
    if (!NOT_A_PERSON.test(firstWord)) {
      const who = GROUP.test(firstWord) ? "Team" : owner;
      return `${who} — ${capitalize(endSentence(stripEnd(task)))}`;
    }
  }
  const label = OWNER_LABEL.exec(stripped);
  if (label && stripped !== sentence) {
    const owner = label[1] ?? "";
    if (!NOT_A_PERSON.test(owner.split(" ")[0] ?? owner)) {
      return `${owner} — ${capitalize(endSentence(stripEnd(label[2] ?? "")))}`;
    }
  }
  if (stripped !== sentence || ACTION_KEYWORD.test(sentence)) {
    return `Unassigned — ${capitalize(endSentence(stripEnd(stripped)))}`;
  }
  return null;
}

/** Extracts a structured summary from raw meeting notes using keyword and pattern rules only. */
export function summarizeMeeting(notes: string): MeetingSummary {
  const sentences = splitSentences(notes).filter((s) => !/^(attendees|participants|present|date|agenda)\s*:/i.test(s));
  const decisions: string[] = [];
  const actions: string[] = [];
  const deadlines: string[] = [];

  for (const sentence of sentences) {
    const clean = endSentence(sentence.replace(/^(decisions?|deadlines?)\s*[:–-]\s*/i, ""));
    const isDecision = DECISION.test(sentence) || /^decisions?\s*[:–-]/i.test(sentence);
    if (isDecision) decisions.push(capitalize(clean));

    const action = findAction(sentence);
    if (action && !(isDecision && action.startsWith("Unassigned"))) actions.push(action);

    const date = DEADLINE.exec(sentence);
    if (date?.[1]) deadlines.push(`${capitalize(date[1])} — ${capitalize(clean)}`);
  }

  const attendees = /^(?:attendees|participants|present)\s*:\s*(.+)$/im.exec(notes)?.[1]?.trim();
  const highlights = topSentences(sentences, Math.min(3, sentences.length)).map(endSentence);
  const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const summary = [
    attendees ? `Attendees: ${stripEnd(attendees)}.` : "",
    highlights.join(" "),
    `In total the notes contain ${count(decisions.length, "decision")}, ${count(actions.length, "action item")} and ${count(deadlines.length, "deadline")}.`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { summary, decisions, actions, deadlines };
}

export const MEETING_SAMPLE = `Attendees: Maya, Daniel, Aisha, Tom

Weekly product sync for the mobile app relaunch. Maya opened by sharing that beta sign-ups reached 1,240, which is 18% above target.
Daniel reported that the checkout bug on Android is still open and is blocking the release candidate.
We discussed two options for the onboarding flow and agreed to go with the shorter three-step version.
The team decided to move the public launch from 4 November to 11 November to leave time for testing.
Aisha will prepare the updated launch email sequence by Friday.
Daniel will fix the Android checkout bug before next Wednesday.
Tom to book the usability testing sessions with five customers by 30 October.
Maya needs to confirm the revised budget with finance by end of week.
Action: share the meeting recording with the wider team.
Next sync is on Tuesday.`;
