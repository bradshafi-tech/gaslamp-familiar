import { getUser } from "./community";

export type DmMessage = {
  id: string;
  from: string;
  to: string;
  text: string;
  at: number;
};

export type DmConversation = {
  with: string;
  preview: string;
  at: number;
  unread: number;
};

function authHeaders(): HeadersInit {
  const u = getUser();
  return u
    ? { Authorization: `Bearer ${u.token}`, "Content-Type": "application/json" }
    : { "Content-Type": "application/json" };
}

export async function fetchConversations(): Promise<{ conversations: DmConversation[]; unread: number }> {
  const res = await fetch("/api/messages", { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not load messages.");
  return {
    conversations: Array.isArray(data.conversations) ? data.conversations : [],
    unread: Number(data.unread) || 0,
  };
}

export async function fetchUnreadCount(): Promise<number> {
  try {
    const res = await fetch("/api/messages/unread", { headers: authHeaders() });
    if (!res.ok) return 0;
    const data = await res.json();
    return Number(data.unread) || 0;
  } catch {
    return 0;
  }
}

export async function fetchThread(username: string): Promise<{ with: string; messages: DmMessage[] }> {
  const res = await fetch(`/api/messages/${encodeURIComponent(username)}`, { headers: authHeaders() });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not load thread.");
  return {
    with: String(data.with || username),
    messages: Array.isArray(data.messages) ? data.messages : [],
  };
}

export async function sendMessage(username: string, text: string): Promise<{ message: DmMessage; messages: DmMessage[] }> {
  const res = await fetch(`/api/messages/${encodeURIComponent(username)}`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ text }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not send.");
  return {
    message: data.message as DmMessage,
    messages: Array.isArray(data.messages) ? data.messages : [],
  };
}
