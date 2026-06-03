import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { MessagesUI } from "./messages-ui";

type MessageRow = {
  id: string;
  client_id: string;
  author_id: string;
  body: string;
  created_at: string;
  client: { company: string } | null;
  author: { name: string } | null;
};

export default async function MessagesPage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();

  const [profileRes, messagesRes, clientsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, name")
      .eq("id", user?.id ?? "")
      .maybeSingle(),
    supabase
      .from("messages")
      .select(`
        id, client_id, author_id, body, created_at,
        client:clients ( company ),
        author:profiles!messages_author_id_fkey ( name )
      `)
      .order("created_at", { ascending: true })
      .limit(500),
    supabase
      .from("clients")
      .select("id, company")
      .order("company", { ascending: true }),
  ]);

  const profile = profileRes.data;
  const rows = (messagesRes.error ? [] : (messagesRes.data as unknown as MessageRow[])) ?? [];
  const clients = (clientsRes.data ?? []).map((c) => ({ id: c.id, name: c.company }));

  // Build threads (last message preview per client)
  const threadMap = new Map<string, {
    client_id: string;
    client: string;
    last: string;
    last_author: string;
    last_at: string;
  }>();

  // Build full message list per client
  const messageMap: Record<string, Array<{
    id: string;
    body: string;
    author: string;
    author_id: string;
    created_at: string;
  }>> = {};

  for (const r of rows) {
    threadMap.set(r.client_id, {
      client_id: r.client_id,
      client: r.client?.company ?? "—",
      last: r.body,
      last_author: r.author?.name ?? "Unknown",
      last_at: r.created_at,
    });
    if (!messageMap[r.client_id]) messageMap[r.client_id] = [];
    messageMap[r.client_id].push({
      id: r.id,
      body: r.body,
      author: r.author?.name ?? "Unknown",
      author_id: r.author_id,
      created_at: r.created_at,
    });
  }

  const threads = Array.from(threadMap.values())
    .sort((a, b) => new Date(b.last_at).getTime() - new Date(a.last_at).getTime());

  return (
    <div>
      <PageHeader
        eyebrow="Team"
        title="Messages"
        subtitle="Internal team conversations about every client. Only your workspace can see these."
      />
      <MessagesUI
        threads={threads}
        initialMessages={messageMap}
        currentUserId={profile?.id ?? ""}
        currentUserName={profile?.name ?? "You"}
        allClients={clients}
      />
    </div>
  );
}
