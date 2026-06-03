/**
 * Summarize a lead's recent activity into a tight "where things stand" paragraph.
 * Uses Vercel AI Gateway via @ai-sdk/gateway — auto-auths with the project's
 * OIDC token on Vercel, or with AI_GATEWAY_API_KEY locally.
 */

import { generateText } from "ai";
import { gateway } from "@ai-sdk/gateway";

const MODEL = process.env.LEAD_SUMMARY_MODEL || "anthropic/claude-haiku-4.5";

export type ActivityForSummary = {
  type: string;
  direction: string;
  body: string;
  created_at: string;
  author: string;
};

export type LeadForSummary = {
  name: string;
  phone: string;
  email: string;
  company: string;
  stage: string;
  source: string;
  objections: string[];
};

export async function summarizeLead(
  lead: LeadForSummary,
  activities: ActivityForSummary[],
): Promise<string> {
  const transcript = activities
    .slice()
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map((a) => {
      const ts = new Date(a.created_at).toISOString().replace("T", " ").slice(0, 16);
      const arrow = a.direction === "inbound" ? "←" : a.direction === "outbound" ? "→" : "·";
      const who = a.author || (a.direction === "inbound" ? "Lead" : "Rep");
      return `[${ts}] ${arrow} ${a.type.toUpperCase()} (${who}): ${a.body}`;
    })
    .join("\n");

  const system =
    "You are a sales operations analyst. Summarize where a lead stands so a busy founder can read it in five seconds and know exactly what to do next. Be concrete. No filler, no AI tone. Never use long dashes or double-hyphens.";

  const user = [
    `LEAD`,
    `Name: ${lead.name || "(unknown)"}`,
    `Phone: ${lead.phone || "—"}`,
    `Email: ${lead.email || "—"}`,
    `Company: ${lead.company || "—"}`,
    `Stage: ${lead.stage}`,
    `Source: ${lead.source}`,
    `Known objections: ${lead.objections.length ? lead.objections.join(", ") : "none"}`,
    ``,
    `ACTIVITY (oldest first):`,
    transcript || "(none yet)",
    ``,
    `Write a summary in this exact shape, no preamble:`,
    `Status: <one sentence, where they are in the buying decision>`,
    `Last contact: <what was actually said/done most recently and who initiated>`,
    `Next move: <one sentence the rep should do next, concrete>`,
    `Risks: <objections, stalls, or red flags, comma-separated; "none" if none>`,
  ].join("\n");

  const { text } = await generateText({
    model: gateway(MODEL),
    system,
    prompt: user,
    temperature: 0.2,
  });

  const content = text.trim();
  if (!content) throw new Error("AI Gateway returned no content");
  return content;
}
