import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

// team_messages is not in the generated types yet
const db = supabase as any;
const field = "w-full rounded-xl border border-input bg-card px-4 py-3";
const btn = "rounded-xl bg-cta px-5 py-3 font-semibold text-cta-foreground";
const prefix = "Meeting: ";

// Meetings are stored as team links, so no new table is needed
function Meetings({ teamId, uid }: { teamId: string; uid: string }) {
  const [failed, setFailed] = useState("");
  const meetings = useQuery({
    queryKey: ["mine", "meetings", teamId],
    queryFn: async () => {
      const [team, links] = await Promise.all([
        supabase.from("teams").select("leader_id").eq("id", teamId).single(),
        supabase.from("external_links").select("*").eq("team_id", teamId).like("label", `${prefix}%`).order("label"),
      ]);
      if (links.error) throw links.error;
      return { isLeader: team.data?.leader_id === uid, list: links.data };
    },
  });

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const label = `${prefix}${String(f.get("when")).replace("T", " ")} · ${String(f.get("title")).trim()}`;
    const { error } = await supabase.from("external_links").insert({ team_id: teamId, kind: "other", label, url: String(f.get("url")) });
    setFailed(error ? error.message : "");
    if (!error) form.reset();
    await meetings.refetch();
  }

  async function remove(id: string) {
    const { error } = await supabase.from("external_links").delete().eq("id", id);
    setFailed(error ? error.message : "");
    await meetings.refetch();
  }

  return (
    <section className="surface space-y-3 p-5">
      <h2 className="text-xl font-bold">Meetings</h2>
      {meetings.data?.list.length === 0 && <p className="text-muted-foreground">No meetings scheduled.</p>}
      {meetings.data?.list.map((m) => (
        <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
          <p dir="auto" className="font-semibold">{m.label.slice(prefix.length)}</p>
          <div className="flex items-center gap-3">
            {/^https?:/i.test(m.url) && <a href={m.url} target="_blank" rel="noreferrer" className={btn}>Join</a>}
            {meetings.data.isLeader && <button onClick={() => remove(m.id)} className="text-sm underline">Delete</button>}
          </div>
        </div>
      ))}
      {meetings.data?.isLeader && (
        <form onSubmit={add} className="grid gap-2 md:grid-cols-4">
          <input name="title" required maxLength={60} placeholder="Meeting title" className={field} />
          <input name="when" type="datetime-local" required aria-label="Date and time" className={field} />
          <input name="url" type="url" required pattern="https?://.*" placeholder="Google Meet or Zoom link" className={field} />
          <button className={btn}>Add meeting</button>
        </form>
      )}
      <p role="status" className="text-sm">{failed}</p>
    </section>
  );
}

export function TeamChat({ teamId, uid }: { teamId: string; uid: string }) {
  const [status, setStatus] = useState("");
  const [reply, setReply] = useState<any>(null);
  const chat = useQuery({
    queryKey: ["mine", "messages", teamId],
    refetchInterval: 4000,
    queryFn: async () => {
      const [messages, team] = await Promise.all([
        db.from("team_messages").select("*, profiles(full_name)").eq("team_id", teamId).order("created_at", { ascending: false }).limit(100),
        supabase.from("teams").select("leader_id").eq("id", teamId).single(),
      ]);
      if (messages.error) throw messages.error;
      return { list: (messages.data as any[]).reverse(), isLeader: team.data?.leader_id === uid };
    },
  });
  const list = chat.data?.list ?? [];

  async function run(action: PromiseLike<{ error: { message: string } | null }>, done = "") {
    const { error } = await action;
    setStatus(error ? error.message : done);
    await chat.refetch();
    return !error;
  }

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const body = String(f.get("body")).trim();
    const link = String(f.get("link"));
    if (!body) return;
    const row = { team_id: teamId, user_id: uid, body, ...(reply && { reply_to: reply.id }), ...(link && { file_url: link }) };
    if (await run(db.from("team_messages").insert(row))) {
      form.reset();
      setReply(null);
    }
  }

  return (
    <>
      <Meetings teamId={teamId} uid={uid} />
      <section className="surface p-5">
        <h2 className="text-xl font-bold">Team Chat</h2>
        {list.some((m) => m.pinned) && (
          <div className="mt-3 rounded-xl border border-mint p-3 text-sm">
            <p className="font-bold">Pinned</p>
            {list.filter((m) => m.pinned).map((m) => <p key={m.id} dir="auto" className="mt-1">{m.profiles?.full_name}: {m.body}</p>)}
          </div>
        )}
        <div className="my-4 flex h-96 flex-col gap-3 overflow-y-auto">
          {chat.isPending && <p>Loading...</p>}
          {chat.error && <p role="alert">Could not load messages.</p>}
          {chat.data && list.length === 0 && <p className="text-muted-foreground">Say hello to your team.</p>}
          {list.map((m) => {
            const original = list.find((o) => o.id === m.reply_to);
            return (
              <div key={m.id} className={`max-w-[80%] ${m.user_id === uid ? "self-end" : "self-start"}`}>
                <div className={`rounded-2xl px-4 py-2 ${m.user_id === uid ? "bg-primary text-primary-foreground" : "bg-mint-soft"}`}>
                  <p className="text-xs font-bold opacity-80">{m.profiles?.full_name} · {new Date(m.created_at).toLocaleString()}</p>
                  {original && <p dir="auto" className="my-1 border-l-4 border-mint pl-2 text-xs opacity-80">{original.profiles?.full_name}: {original.body.slice(0, 80)}</p>}
                  <p dir="auto" className="whitespace-pre-wrap break-words">{m.body}</p>
                  {/^https?:/i.test(m.file_url ?? "") && <a href={m.file_url} target="_blank" rel="noreferrer" className="break-all text-sm underline">Open shared link</a>}
                </div>
                <div className="mt-1 flex gap-3 text-xs underline">
                  <button onClick={() => setReply(m)}>Reply</button>
                  <button onClick={() => run(db.from("team_messages").update({ pinned: !m.pinned }).eq("id", m.id))}>{m.pinned ? "Unpin" : "Pin"}</button>
                  {chat.data!.isLeader && <button onClick={() => run(supabase.from("tasks").insert({ team_id: teamId, title: m.body.slice(0, 80), description: m.body }), "Task added to To Do.")}>Make task</button>}
                </div>
              </div>
            );
          })}
        </div>
        {reply && <p className="mb-2 text-sm">Replying to {reply.profiles?.full_name} <button onClick={() => setReply(null)} className="underline">Cancel</button></p>}
        <form onSubmit={send} className="grid gap-2 md:grid-cols-[2fr_1fr_auto]">
          <input name="body" dir="auto" required maxLength={1000} placeholder="Write a message" className={field} />
          <input name="link" type="url" pattern="https?://.*" placeholder="File or link (optional)" className={field} />
          <button className={btn}>Send</button>
        </form>
        <p role="status" className="text-sm">{status}</p>
      </section>
    </>
  );
}
