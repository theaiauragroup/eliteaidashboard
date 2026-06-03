"use client";

import { useState, useTransition, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { MessageSquare, Send, Plus, Search, X } from "lucide-react";
import { sendMessageAction } from "@/lib/actions/messages";
import { useToast } from "@/components/toast";

type Message = {
  id: string;
  body: string;
  author: string;
  author_id: string;
  created_at: string;
};

type Thread = {
  client_id: string;
  client: string;
  last: string;
  last_author: string;
  last_at: string;
};

type Client = {
  id: string;
  name: string;
};

type Props = {
  threads: Thread[];
  initialMessages: Record<string, Message[]>;
  currentUserId: string;
  currentUserName: string;
  allClients: Client[];
};

function timeLabel(iso: string) {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function Avatar({ name, isMe }: { name: string; isMe: boolean }) {
  return (
    <div className={cn(
      "h-7 w-7 shrink-0 rounded-full grid place-items-center text-[10px] font-semibold text-white mt-0.5",
      isMe ? "bg-accent" : "bg-ink-mute"
    )}>
      {name.slice(0, 2).toUpperCase()}
    </div>
  );
}

export function MessagesUI({
  threads: initialThreads,
  initialMessages,
  currentUserId,
  currentUserName,
  allClients,
}: Props) {
  const [threads, setThreads] = useState<Thread[]>(initialThreads);
  const [allMessages, setAllMessages] = useState<Record<string, Message[]>>(initialMessages);
  const [active, setActive] = useState<Thread | null>(initialThreads[0] ?? null);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [showNewThread, setShowNewThread] = useState(false);
  const [clientSearch, setClientSearch] = useState("");
  const [isPending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);
  const toast = useToast();

  const messages = active ? (allMessages[active.client_id] ?? []) : [];

  const filteredThreads = threads.filter((t) =>
    t.client.toLowerCase().includes(search.toLowerCase())
  );

  // Clients that don't have a thread yet
  const clientsWithoutThread = allClients.filter(
    (c) => !threads.find((t) => t.client_id === c.id)
  );

  const filteredNewClients = clientsWithoutThread.filter((c) =>
    c.name.toLowerCase().includes(clientSearch.toLowerCase())
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, active?.client_id]);

  function startThread(client: Client) {
    const newThread: Thread = {
      client_id: client.id,
      client: client.name,
      last: "",
      last_author: "",
      last_at: new Date().toISOString(),
    };
    setThreads((prev) => [newThread, ...prev]);
    setAllMessages((prev) => ({ ...prev, [client.id]: [] }));
    setActive(newThread);
    setShowNewThread(false);
    setClientSearch("");
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !active) return;

    const optimistic: Message = {
      id: `tmp-${Date.now()}`,
      body: text,
      author: currentUserName,
      author_id: currentUserId,
      created_at: new Date().toISOString(),
    };

    setAllMessages((prev) => ({
      ...prev,
      [active.client_id]: [...(prev[active.client_id] ?? []), optimistic],
    }));

    // Update thread preview
    setThreads((prev) =>
      prev.map((t) =>
        t.client_id === active.client_id
          ? { ...t, last: text, last_author: currentUserName, last_at: optimistic.created_at }
          : t
      )
    );

    setDraft("");

    startTransition(async () => {
      const result = await sendMessageAction(active.client_id, text);
      if (result.error) {
        setAllMessages((prev) => ({
          ...prev,
          [active.client_id]: (prev[active.client_id] ?? []).filter(
            (m) => m.id !== optimistic.id
          ),
        }));
        setDraft(text);
        toast.push({ type: "error", title: "Could not send", description: result.error });
      }
    });
  }

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-px bg-border border border-border rise rise-1"
      style={{ height: "calc(100vh - 220px)" }}
    >
      {/* ── Left: thread list ── */}
      <div className="bg-surface flex flex-col overflow-hidden">

        {/* Search + New button */}
        <div className="px-3 py-2.5 border-b border-border space-y-2 shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 bg-bg border border-border rounded-lg px-2.5 py-1.5">
              <Search className="h-3 w-3 text-ink-faint shrink-0" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search threads…"
                className="flex-1 bg-transparent text-[12px] text-ink placeholder:text-ink-faint focus:outline-none"
              />
            </div>
            <button
              onClick={() => setShowNewThread((v) => !v)}
              className={cn(
                "h-8 w-8 shrink-0 grid place-items-center border transition-colors rounded-lg",
                showNewThread
                  ? "bg-accent border-accent text-white"
                  : "border-border text-ink-mute hover:text-ink hover:border-accent/40"
              )}
              title="New thread"
            >
              {showNewThread ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            </button>
          </div>

          {/* New thread — client picker */}
          {showNewThread && (
            <div className="border border-border rounded-lg overflow-hidden bg-bg">
              <div className="px-2.5 py-2 border-b border-border">
                <input
                  autoFocus
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Pick a client…"
                  className="w-full bg-transparent text-[12px] text-ink placeholder:text-ink-faint focus:outline-none"
                />
              </div>
              <div className="max-h-40 overflow-y-auto">
                {filteredNewClients.length === 0 ? (
                  <div className="px-3 py-3 text-[11px] text-ink-faint font-mono text-center">
                    {clientsWithoutThread.length === 0
                      ? "All clients have threads"
                      : "No matches"}
                  </div>
                ) : (
                  filteredNewClients.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => startThread(c)}
                      className="w-full text-left px-3 py-2 text-[12px] text-ink hover:bg-surface-hover transition-colors border-b border-border last:border-b-0"
                    >
                      {c.name}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Thread list */}
        <div className="flex-1 overflow-y-auto">
          {filteredThreads.length === 0 ? (
            <div className="p-6 text-center text-[11px] text-ink-faint font-mono">
              {threads.length === 0 ? "No threads yet — click + to start one" : "No results"}
            </div>
          ) : (
            filteredThreads.map((t) => (
              <button
                key={t.client_id}
                onClick={() => setActive(t)}
                className={cn(
                  "w-full text-left px-4 py-3.5 border-b border-border hover:bg-surface-hover transition-colors",
                  active?.client_id === t.client_id &&
                    "bg-accent-soft border-l-2 border-l-accent"
                )}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="text-[13px] text-ink font-semibold truncate">
                    {t.client}
                  </div>
                  {t.last_at && (
                    <div className="text-[10px] text-ink-faint font-mono shrink-0 ml-2">
                      {timeLabel(t.last_at)}
                    </div>
                  )}
                </div>
                {t.last ? (
                  <div className="text-[11px] text-ink-mute line-clamp-1 leading-snug">
                    <span className="text-ink-dim font-medium">{t.last_author}:</span>{" "}
                    {t.last}
                  </div>
                ) : (
                  <div className="text-[11px] text-ink-faint font-mono italic">
                    No messages yet
                  </div>
                )}
              </button>
            ))
          )}
        </div>
      </div>

      {/* ── Right: thread view ── */}
      {active ? (
        <div className="bg-bg-elevated flex flex-col min-h-0">

          {/* Header */}
          <div className="px-5 py-3 border-b border-border bg-surface flex items-center gap-2.5 shrink-0">
            <MessageSquare className="h-4 w-4 text-ink-mute" />
            <span className="text-[14px] font-semibold text-ink">{active.client}</span>
            <span className="text-[11px] text-ink-faint font-mono ml-auto">
              {messages.length} message{messages.length === 1 ? "" : "s"}
            </span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 min-h-0">
            {messages.length === 0 ? (
              <div className="h-full grid place-items-center text-center">
                <div>
                  <MessageSquare
                    className="h-6 w-6 mx-auto text-ink-faint mb-2"
                    strokeWidth={1.5}
                  />
                  <div className="text-[13px] text-ink mb-1">
                    Start the conversation about {active.client}
                  </div>
                  <div className="text-[11px] text-ink-faint font-mono">
                    Only your team can see these messages
                  </div>
                </div>
              </div>
            ) : (
              <>
                {messages.map((msg) => {
                  const isMe = msg.author_id === currentUserId;
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex gap-2.5",
                        isMe && "flex-row-reverse"
                      )}
                    >
                      <Avatar name={msg.author || "?"} isMe={isMe} />
                      <div
                        className={cn(
                          "max-w-[72%] space-y-1",
                          isMe && "items-end flex flex-col"
                        )}
                      >
                        <div
                          className={cn(
                            "px-3.5 py-2.5 text-[13px] leading-relaxed rounded-lg",
                            isMe
                              ? "bg-accent text-white rounded-tr-none"
                              : "bg-surface border border-border text-ink rounded-tl-none"
                          )}
                        >
                          {msg.body}
                        </div>
                        <div className="text-[10px] text-ink-faint font-mono px-1">
                          {isMe ? "You" : msg.author} · {timeLabel(msg.created_at)}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={send}
            className="px-4 py-3 border-t border-border bg-surface shrink-0 flex gap-2.5 items-end"
          >
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(e as unknown as React.FormEvent);
                }
              }}
              placeholder={`Message about ${active.client}… (Enter to send)`}
              rows={2}
              className="flex-1 px-3 py-2.5 bg-bg border border-border rounded-lg text-[13px] text-ink placeholder:text-ink-faint focus:outline-none focus:border-accent/50 resize-none transition-colors"
            />
            <button
              type="submit"
              disabled={!draft.trim() || isPending}
              className="h-10 w-10 shrink-0 grid place-items-center bg-accent hover:bg-accent-strong disabled:opacity-30 disabled:cursor-not-allowed text-white transition-colors rounded-lg"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-bg-elevated grid place-items-center">
          <div className="text-center">
            <MessageSquare className="h-7 w-7 mx-auto text-ink-faint mb-2" strokeWidth={1.5} />
            <div className="text-[12px] text-ink-mute font-mono">Select a thread or start a new one</div>
          </div>
        </div>
      )}
    </div>
  );
}
