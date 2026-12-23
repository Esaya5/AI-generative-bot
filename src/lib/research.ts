import { capitalize, endSentence, splitSentences, stripEnd, topKeywords, topSentences } from "./text";

export interface ResearchInput {
  topic: string;
  text: string;
}

export interface ResearchResult {
  overview: string;
  insights: string[];
  recommendations: string[];
}

/**
 * Builds a structured brief. With pasted text it only re-uses the user's own sentences;
 * with a topic alone it returns a neutral research framework. It never invents facts or sources.
 */
export function buildResearch(input: ResearchInput): ResearchResult {
  const topic = stripEnd(input.topic);
  const sentences = splitSentences(input.text);

  if (sentences.length >= 2) {
    const keywords = topKeywords(input.text, 5);
    const subject = topic || (keywords.length ? keywords.slice(0, 2).join(" and ") : "the provided text");
    const insights = topSentences(sentences, Math.min(5, Math.max(2, Math.ceil(sentences.length / 2)))).map((s) =>
      capitalize(endSentence(s)),
    );
    const lead = endSentence(sentences[0] ?? "");
    const wordCount = input.text.trim().split(/\s+/).length;
    const [k1, k2, k3] = keywords;

    const overview = [
      `This brief is based only on the text you provided about ${subject} (${sentences.length} sentences, about ${wordCount} words).`,
      `The text opens with: “${lead}”`,
      keywords.length ? `The most frequently mentioned themes are: ${keywords.join(", ")}.` : "",
    ]
      .filter(Boolean)
      .join(" ");

    const recommendations = [
      k1
        ? `Verify the statements about “${k1}” against a primary, trusted source before relying on them.`
        : "Verify the main statements against a primary, trusted source before relying on them.",
      k2
        ? `Look for an independent perspective on “${k2}” to check whether the text presents a balanced view.`
        : "Look for an independent perspective to check whether the text presents a balanced view.",
      k3
        ? `Note any figures or dates linked to “${k3}” and confirm they are current.`
        : "Note any figures or dates in the text and confirm they are current.",
      "Write down what the text does not cover, and list those gaps as follow-up questions.",
      `Summarise how ${subject} affects your own team or project in two or three sentences before sharing.`,
    ];

    return { overview, insights, recommendations };
  }

  const subject = topic || "your topic";
  return {
    overview: `This is a starting framework for researching ${subject}. No article text was provided and no external sources were consulted, so the points below are questions and angles to investigate rather than established facts.`,
    insights: [
      `Definition and scope — What exactly does “${subject}” include, and what is outside its scope?`,
      `Why it matters now — Which recent changes make ${subject} relevant to your workplace?`,
      `People affected — Which teams, customers or partners are most affected by ${subject}?`,
      `Benefits and opportunities — What measurable improvements could ${subject} bring?`,
      `Risks and limitations — What could go wrong, and what are the costs or constraints?`,
      `Evidence — Which data, case studies or expert views would confirm or challenge your assumptions?`,
    ],
    recommendations: [
      `Collect three to five reputable sources on ${subject} (industry reports, academic papers or official guidance) and note their publication dates.`,
      "Paste a relevant article into this tool to get insights drawn directly from its text.",
      "Compare at least two viewpoints that disagree with each other and record where they differ.",
      "Turn the questions above into a one-page brief with a clear recommendation for your team.",
      "Record every source you use so that claims can be checked later.",
    ],
  };
}

export const RESEARCH_SAMPLE: ResearchInput = {
  topic: "Hybrid work and team productivity",
  text: `Hybrid work has become the default arrangement for many office-based teams. Employees typically split their week between home and the office, which gives them more control over when and where they do focused work. Teams that plan their office days around collaboration report fewer scheduling conflicts and shorter meetings. However, hybrid work can weaken informal communication, because quick questions that used to happen at a desk now require a message or a call. New employees are affected the most, since they have fewer chances to learn by observing colleagues. Managers also find it harder to notice when someone is overloaded. Clear team agreements about availability, response times and meeting-free hours help reduce these problems. Shared documentation makes hybrid work easier because decisions are written down instead of being held in conversations. Organisations that review their hybrid work policy every few months tend to adapt faster to what their teams actually need.`,
};
