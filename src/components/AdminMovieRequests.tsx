"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCircle2, MessageSquare, RefreshCw, Send } from "lucide-react";

export type MovieRequestRow = {
  id: string;
  deviceId: string;
  movieTitle: string;
  details: string | null;
  status: string;
  adminReply: string | null;
  createdAt: string;
  repliedAt: string | null;
};

export default function AdminMovieRequests({ initialRequests }: { initialRequests: MovieRequestRow[] }) {
  const [requests, setRequests] = useState(initialRequests);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function refreshRequests() {
    try {
      const response = await fetch("/api/admin/movie-requests", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data.requests)) setRequests(data.requests);
    } catch { /* keep the last loaded requests visible */ }
  }

  useEffect(() => {
    const timer = window.setInterval(refreshRequests, 30000);
    return () => window.clearInterval(timer);
  }, []);

  async function saveReply(item: MovieRequestRow) {
    const reply = (drafts[item.id] ?? item.adminReply ?? "").trim();
    if (!reply) { setError("Andika jibu kabla ya kutuma."); return; }
    setBusy(item.id); setError("");
    try {
      const response = await fetch("/api/admin/movie-requests", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, reply, status: "answered" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Imeshindikana kuhifadhi jibu.");
      setRequests((old) => old.map((row) => row.id === item.id ? { ...row, adminReply: reply, status: "answered", repliedAt: new Date().toISOString() } : row));
      setDrafts((old) => ({ ...old, [item.id]: reply }));
    } catch (e) { setError(e instanceof Error ? e.message : "Hitilafu imetokea."); }
    finally { setBusy(null); }
  }

  const pending = requests.filter((r) => r.status === "pending").length;
  return (
    <div className="space-y-5 text-white">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-violet-500/15 text-violet-300 flex items-center justify-center"><MessageSquare className="w-5 h-5" /></div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl font-bold">Movie Requests</h1>
          <p className="text-sm text-slate-400">Maombi ya filamu kutoka kwenye ETUZA HUB app.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-amber-500/15 text-amber-300 px-3 py-1 text-xs font-semibold">{pending} pending</span>
          <button onClick={refreshRequests} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5"><RefreshCw className="w-3.5 h-3.5" /> Refresh</button>
        </div>
      </div>
      {error ? <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 text-red-300 p-3 text-sm">{error}</p> : null}
      {requests.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-8 text-center">
          <Bell className="w-8 h-8 text-slate-500 mx-auto mb-3" />
          <p className="font-semibold">Bado hakuna maombi</p>
          <p className="text-sm text-slate-500 mt-1">Maombi mapya yataonekana hapa.</p>
        </div>
      ) : requests.map((item) => (
        <article key={item.id} className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-start gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold break-words">{item.movieTitle}</h2>
              <p className="text-xs text-slate-500 mt-1">{new Date(item.createdAt).toLocaleString()}</p>
            </div>
            <span className={`text-[11px] rounded-full px-2.5 py-1 ${item.status === "answered" ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>{item.status}</span>
          </div>
          {item.details ? <p className="text-sm text-slate-300 whitespace-pre-wrap break-words">{item.details}</p> : null}
          <div className="text-[11px] text-slate-600 break-all">Device: {item.deviceId}</div>
          {item.adminReply ? <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3"><p className="text-[11px] text-emerald-300 font-semibold mb-1 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Jibu lililotumwa</p><p className="text-sm text-slate-200 whitespace-pre-wrap break-words">{item.adminReply}</p></div> : null}
          <label className="block text-xs text-slate-400 font-medium">Jibu kwa mtumiaji</label>
          <textarea value={drafts[item.id] ?? item.adminReply ?? ""} onChange={(e) => setDrafts((old) => ({ ...old, [item.id]: e.target.value }))} rows={3} maxLength={1200} placeholder="Andika majibu yako hapa..." className="w-full min-w-0 rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-white placeholder:text-slate-600 outline-none focus:border-violet-500 resize-y" />
          <div className="flex justify-end">
            <button onClick={() => saveReply(item)} disabled={busy === item.id} className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-4 py-2.5 text-sm font-semibold">
              <Send className="w-4 h-4" /> {busy === item.id ? "Inatuma..." : "Tuma Jibu"}
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
