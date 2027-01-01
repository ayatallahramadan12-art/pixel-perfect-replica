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
  const [failed, setFailed] = useState("");
  const chat = useQuery({
    queryKey: ["mine", "messages", teamId],
    refetchInterval: 4000,
    queryFn: async () => {
      const { data, error } = await db.from("team_messages").select("*, profiles(full_name)").eq("team_id", teamId).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data as any[]).reverse();
    },
  });

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = String(new FormData(form).get("body")).trim();
    if (!body) return;
    const { error } = await db.from("team_messages").insert({ team_id: teamId, user_id: uid, body });
    setFailed(error ? error.message : "");
    if (!error) form.reset();
    await chat.refetch();
  }

  return (
    <>
      <Meetings teamId={teamId} uid={uid} />
      <section className="surface p-5">
        <h2 className="text-xl font-bold">Team Chat</h2>
        <div className="my-4 flex h-96 flex-col gap-3 overflow-y-auto">
          {chat.error && <p role="alert">Could not load messages.</p>}
          {chat.data?.length === 0 && <p className="text-muted-foreground">Say hello to your team.</p>}
          {chat.data?.map((m) => (
            <div key={m.id} className={`max-w-[80%] rounded-2xl px-4 py-2 ${m.user_id === uid ? "self-end bg-primary text-primary-foreground" : "self-start bg-mint-soft"}`}>
              <p className="text-xs font-bold opacity-80">{m.profiles?.full_name}</p>
              <p dir="auto" className="whitespace-pre-wrap break-words">{m.body}</p>
            </div>
          ))}
        </div>
        <form onSubmit={send} className="flex gap-2">
          <input name="body" dir="auto" required maxLength={1000} placeholder="Write a message" className={field} />
          <button className={btn}>Send</button>
        </form>
        <p role="status" className="text-sm">{failed}</p>
      </section>
    </>
  );
}
