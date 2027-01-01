import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Layout } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/chat")({ component: Chat });

// team_messages is not in the generated types yet
const db = supabase as any;

function Chat() {
  const [selected, setSelected] = useState("");
  const [failed, setFailed] = useState("");
  const mine = useQuery({
    queryKey: ["mine", "chat-teams"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getSession();
      const uid = auth.session?.user.id;
      if (!uid) return null;
      const { data, error } = await supabase.from("team_members").select("team_id, teams(name)").eq("user_id", uid);
      if (error) throw error;
      return { uid, teams: data };
    },
  });
  const teamId = selected || mine.data?.teams[0]?.team_id || "";
  const chat = useQuery({
    queryKey: ["mine", "messages", teamId],
    enabled: teamId !== "",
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
    const { error } = await db.from("team_messages").insert({ team_id: teamId, user_id: mine.data!.uid, body });
    setFailed(error ? error.message : "");
    if (!error) form.reset();
    await chat.refetch();
  }

  return (
    <Layout>
      <div className="page max-w-3xl py-8">
        <h1 className="mb-4 text-3xl font-bold">Team Chat</h1>
        {mine.data === null && <a href="/auth" className="underline">Log in to chat</a>}
        {mine.data && !teamId && <p>Join or create a team first.</p>}
        {teamId && (
          <div className="surface p-5">
            <select value={teamId} onChange={(e) => setSelected(e.target.value)} aria-label="Team" className="w-full rounded-xl border border-input bg-card px-3 py-2">
              {mine.data!.teams.map((t) => <option key={t.team_id} value={t.team_id}>{t.teams?.name}</option>)}
            </select>
            <div className="my-4 flex h-96 flex-col gap-3 overflow-y-auto">
              {chat.error && <p role="alert">Could not load messages.</p>}
              {chat.data?.length === 0 && <p className="text-muted-foreground">Say hello to your team.</p>}
              {chat.data?.map((m) => (
                <div key={m.id} className={`max-w-[80%] rounded-2xl px-4 py-2 ${m.user_id === mine.data!.uid ? "self-end bg-primary text-primary-foreground" : "self-start bg-mint-soft"}`}>
                  <p className="text-xs font-bold opacity-80">{m.profiles?.full_name}</p>
                  <p dir="auto" className="whitespace-pre-wrap break-words">{m.body}</p>
                </div>
              ))}
            </div>
            <form onSubmit={send} className="flex gap-2">
              <input name="body" dir="auto" required maxLength={1000} placeholder="Write a message" className="w-full rounded-xl border border-input bg-card px-4 py-3" />
              <button className="rounded-xl bg-cta px-5 font-semibold text-cta-foreground">Send</button>
            </form>
            <p role="status" className="text-sm">{failed}</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
