import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Five-minute timestamp tolerance — OpenPhone allows replay protection.
const SIGNATURE_TOLERANCE_MS = 5 * 60 * 1000;

type OpenPhoneEvent =
  | "message.received"
  | "message.delivered"
  | "call.completed"
  | "call.recording.completed"
  | "call.summary.completed"
  | "call.transcript.completed";

type Payload = {
  id: string;
  type: OpenPhoneEvent;
  data: {
    object: Record<string, unknown> & {
      id: string;
      from?: string;
      to?: string | string[];
      direction?: "incoming" | "outgoing";
      body?: string;
      text?: string;
      createdAt?: string;
      duration?: number;
      conversationId?: string;
      url?: string;
      transcript?: { text?: string };
      summary?: string | { content?: string };
    };
  };
};

export async function POST(req: NextRequest) {
  const rawBody = await req.text();

  if (!verifySignature(req, rawBody)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: Payload;
  try {
    payload = JSON.parse(rawBody) as Payload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const workspaceId = process.env.OPENPHONE_WORKSPACE_ID;
  if (!workspaceId) {
    console.error("[openphone] OPENPHONE_WORKSPACE_ID not configured");
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  try {
    await handleEvent(payload, workspaceId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[openphone] handler error", err);
    return NextResponse.json({ error: "Handler error" }, { status: 500 });
  }
}

function verifySignature(req: NextRequest, body: string): boolean {
  const signingKey = process.env.OPENPHONE_WEBHOOK_SIGNING_KEY;
  if (!signingKey) {
    // No key configured — refuse in production, allow in dev.
    return process.env.NODE_ENV !== "production";
  }
  const header = req.headers.get("openphone-signature");
  if (!header) return false;

  // Format: "hmac;<version>;<timestamp>;<base64-signature>"
  const parts = header.split(";");
  if (parts.length !== 4 || parts[0] !== "hmac") return false;
  const [, , timestamp, providedSig] = parts;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts)) return false;
  if (Math.abs(Date.now() - ts) > SIGNATURE_TOLERANCE_MS) return false;

  const expected = createHmac("sha256", Buffer.from(signingKey, "base64"))
    .update(`${timestamp}.${body}`)
    .digest("base64");

  const a = Buffer.from(expected);
  const b = Buffer.from(providedSig);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

async function handleEvent(payload: Payload, workspaceId: string) {
  const supabase = createAdminClient();
  const obj = payload.data.object;
  const externalId = obj.id;

  if (payload.type === "message.received" || payload.type === "message.delivered") {
    await handleMessage(supabase, workspaceId, payload, externalId);
    return;
  }

  if (
    payload.type === "call.completed" ||
    payload.type === "call.recording.completed" ||
    payload.type === "call.summary.completed" ||
    payload.type === "call.transcript.completed"
  ) {
    await handleCall(supabase, workspaceId, payload, externalId);
    return;
  }

  // Unknown event — log and 200.
  console.log("[openphone] unhandled event", payload.type);
}

type Supabase = ReturnType<typeof createAdminClient>;

async function handleMessage(
  supabase: Supabase,
  workspaceId: string,
  payload: Payload,
  externalId: string,
) {
  const obj = payload.data.object;
  const direction: "inbound" | "outbound" =
    obj.direction === "outgoing" ? "outbound" : "inbound";

  const counterparty = direction === "inbound" ? obj.from : pickFirst(obj.to);
  const body = (obj.body ?? obj.text ?? "").toString();
  if (!counterparty) return;

  const phone = normalizePhone(counterparty);
  const leadId = await findOrCreateLeadByPhone(supabase, workspaceId, phone, "inbound_sms");

  if (await activityExists(supabase, workspaceId, externalId)) {
    console.log("[openphone] sms already recorded, skipping", { external_id: externalId });
    return;
  }

  const { error } = await supabase.from("activities").insert({
    workspace_id: workspaceId,
    lead_id: leadId,
    type: "sms",
    body: body || "(empty message)",
    direction,
    external_id: externalId,
    created_at: obj.createdAt ?? new Date().toISOString(),
    metadata: {
      conversation_id: obj.conversationId ?? null,
      event_type: payload.type,
    },
  });
  if (error) {
    console.error("[openphone] insert sms activity failed", {
      error: error.message,
      lead_id: leadId,
      external_id: externalId,
      direction,
    });
  } else {
    console.log("[openphone] sms activity inserted", { lead_id: leadId, direction });
  }
}

async function handleCall(
  supabase: Supabase,
  workspaceId: string,
  payload: Payload,
  externalId: string,
) {
  const obj = payload.data.object;
  const direction: "inbound" | "outbound" =
    obj.direction === "outgoing" ? "outbound" : "inbound";

  const counterparty = direction === "inbound" ? obj.from : pickFirst(obj.to);
  if (!counterparty) return;

  const phone = normalizePhone(counterparty);
  const leadId = await findOrCreateLeadByPhone(supabase, workspaceId, phone, "inbound_call");

  const summary =
    typeof obj.summary === "string" ? obj.summary : obj.summary?.content ?? null;
  const transcript = obj.transcript?.text ?? null;
  const recordingUrl = typeof obj.url === "string" ? obj.url : null;

  // For call events we use a synthetic external_id per event-type so summary/transcript
  // updates each become their own activity row (rather than overwriting the call log).
  const eventKey = `${externalId}:${payload.type}`;
  const body =
    payload.type === "call.summary.completed" && summary
      ? `Call summary: ${summary}`
      : payload.type === "call.transcript.completed" && transcript
      ? `Call transcript:\n\n${transcript}`
      : payload.type === "call.recording.completed" && recordingUrl
      ? `Call recording available`
      : `${direction === "inbound" ? "Incoming" : "Outgoing"} call · ${obj.duration ?? 0}s`;

  if (await activityExists(supabase, workspaceId, eventKey)) {
    console.log("[openphone] call event already recorded, skipping", { external_id: eventKey });
    return;
  }

  const { error } = await supabase.from("activities").insert({
    workspace_id: workspaceId,
    lead_id: leadId,
    type: payload.type.includes("transcript") || payload.type.includes("summary") ? "note" : "call",
    body,
    direction,
    external_id: eventKey,
    created_at: obj.createdAt ?? new Date().toISOString(),
    metadata: {
      call_id: externalId,
      duration_seconds: obj.duration ?? null,
      recording_url: recordingUrl,
      transcript,
      summary,
      event_type: payload.type,
    },
  });
  if (error) {
    console.error("[openphone] insert call activity failed", {
      error: error.message,
      lead_id: leadId,
      external_id: eventKey,
    });
  } else {
    console.log("[openphone] call activity inserted", { lead_id: leadId, event: payload.type });
  }
}

async function activityExists(
  supabase: Supabase,
  workspaceId: string,
  externalId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("activities")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("external_id", externalId)
    .maybeSingle();
  return !!data;
}

async function findOrCreateLeadByPhone(
  supabase: Supabase,
  workspaceId: string,
  phone: string,
  source: "inbound_sms" | "inbound_call",
): Promise<string> {
  // 1. Exact phone match on existing lead.
  const { data: existing } = await supabase
    .from("leads")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("phone", phone)
    .maybeSingle();
  if (existing?.id) return existing.id;

  // 2. Otherwise create a new lead, source-tagged.
  const { data: created, error } = await supabase
    .from("leads")
    .insert({
      workspace_id: workspaceId,
      phone,
      source,
      stage: "new",
    })
    .select("id")
    .single();
  if (error) throw new Error(`createLead: ${error.message}`);
  return created.id;
}

function pickFirst(v: string | string[] | undefined): string | undefined {
  if (!v) return undefined;
  return Array.isArray(v) ? v[0] : v;
}

/** Normalize to E.164-ish: "+15551234567". OpenPhone already sends E.164, but be defensive. */
function normalizePhone(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("+")) return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return `+${digits}`;
}
