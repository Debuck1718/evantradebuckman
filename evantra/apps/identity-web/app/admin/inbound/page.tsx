"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

import { Mail, MailOpen, Loader2 } from "lucide-react";

interface InboundEmail {
  id: string;
  messageId: string | null;
  fromEmail: string;
  fromName: string | null;
  toEmail: string;
  subject: string | null;
  bodyText: string | null;
  replyTo: string | null;
  receivedAt: string;
  readAt: string | null;
}

export default function AdminInboundPage() {
  const [emails, setEmails] = useState<InboundEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const replyAttempt = useRef<{ id: string; message: string; requestId: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/inbound", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 403) {
          if (active) setForbidden(true);
          return;
        }
        if (!response.ok) throw new Error("Unable to load inbound emails.");
        const payload = await response.json();
        if (active) setEmails(payload.emails ?? []);
      })
      .catch(() => {
        if (active) setError("Unable to load inbound emails.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function markRead(id: string) {
    setBusyId(id);
    try {
      const response = await fetch("/api/admin/inbound", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) throw new Error("Unable to mark as read.");
      setEmails((current) =>
        current.map((email) =>
          email.id === id
            ? { ...email, readAt: email.readAt ?? new Date().toISOString() }
            : email,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to mark as read.");
    } finally {
      setBusyId(null);
    }
  }

  async function sendReply(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const message = reply.trim();
    if (!message || sending) return;

    if (!replyAttempt.current || replyAttempt.current.id !== id || replyAttempt.current.message !== message) {
      replyAttempt.current = { id, message, requestId: crypto.randomUUID() };
    }

    setError("");
    setSent(false);
    setSending(true);
    try {
      const response = await fetch("/api/admin/inbound/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(replyAttempt.current),
      });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.error ?? "Unable to send the reply.");
      }
      setReply("");
      replyAttempt.current = null;
      setSent(true);
    } catch (err) {
      setError(`${err instanceof Error ? err.message : "Unable to send the reply."} If delivery is uncertain, retry the same draft before editing it.`);
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-5xl px-6 py-10 text-sm text-white/40">
        Loading...
      </main>
    );
  }

  if (forbidden) {
    return (
      <main className="mx-auto w-full max-w-5xl px-6 py-16 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#e6b24a]">
          Restricted
        </p>
        <h1 className="mt-4 text-2xl font-semibold text-white">
          Evantra Team admin access required
        </h1>
        <p className="mt-3 text-sm leading-6 text-white/50">
          The inbound inbox is only available to owners and admins of the
          Evantra Team organization.
        </p>
      </main>
    );
  }

  const unread = emails.filter((email) => !email.readAt).length;

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10 sm:px-8 lg:px-10">
      <header className="mb-10">
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.22em] text-[#e6b24a]">
          Evantra Team
        </p>
        <h1 className="text-3xl font-semibold">Inbound inbox</h1>
        <p className="mt-3 text-sm text-white/50">
          Emails received at your headquarters contact address via Resend.
          {unread > 0 && (
            <span className="ml-2 rounded-full border border-[#e6b24a]/30 bg-[#e6b24a]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#e6b24a]">
              {unread} unread
            </span>
          )}
        </p>
      </header>

      {error && (
        <div className="mb-6 rounded-xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {emails.length === 0 && !error ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center">
          <Mail size={32} className="mx-auto text-white/25" />
          <p className="mt-4 text-sm text-white/40">No inbound emails yet.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {emails.map((email) => {
            const isOpen = openId === email.id;

            return (
              <li
                key={email.id}
                className={`rounded-2xl border p-6 transition ${
                  email.readAt
                    ? "border-white/10 bg-white/[0.03]"
                    : "border-[#e6b24a]/30 bg-[#e6b24a]/[0.06]"
                }`}
              >
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => {
                    setOpenId(isOpen ? null : email.id);
                    setReply("");
                    setSent(false);
                    setError("");
                    if (!email.readAt) {
                      void markRead(email.id);
                    }
                  }}
                  className="flex w-full items-start justify-between gap-4 text-left disabled:opacity-60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-white">
                      {email.subject ?? "(no subject)"}
                    </p>
                    <p className="mt-1 truncate text-sm text-white/50">
                      {email.fromName ? `${email.fromName} · ` : ""}
                      {email.fromEmail} → {email.toEmail}
                    </p>
                    <p className="mt-1 text-xs text-white/30">
                      {new Date(email.receivedAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="mt-1 shrink-0 text-white/40">
                    {email.readAt ? (
                      <MailOpen size={18} />
                    ) : busyId === email.id ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Mail size={18} className="text-[#e6b24a]" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="mt-4 border-t border-white/10 pt-4 text-sm leading-6 text-white/70">
                    <p className="whitespace-pre-wrap">{email.bodyText ?? "(no plain text body)"}</p>
                    <form onSubmit={(event) => void sendReply(event, email.id)} className="mt-5 space-y-3">
                      <label htmlFor={`reply-${email.id}`} className="block text-white/60">
                        Reply to {email.replyTo || email.fromEmail}
                      </label>
                      <textarea
                        id={`reply-${email.id}`}
                        value={reply}
                        onChange={(event) => setReply(event.target.value)}
                        required
                        maxLength={20000}
                        rows={4}
                        disabled={sending}
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none focus:border-[#e6b24a]/50"
                      />
                      <button type="submit" disabled={sending} className="rounded-xl bg-[#e6b24a] px-4 py-2 font-semibold text-[#06131f] disabled:opacity-60">
                        {sending ? "Sending..." : "Send reply"}
                      </button>
                      {sent && <p className="text-emerald-300">Reply accepted for delivery.</p>}
                    </form>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
