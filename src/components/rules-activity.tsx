import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

// new tables are not in the generated types yet
const db = supabase as any;
const sections = [["communication", "Communication rules"], ["meetings", "Meeting schedule"], ["decisions", "Decision-making rules"], ["commitment", "Commitment guidelines"]] as const;
type Props = { teamId: string; uid: string; isLeader: boolean };

export function TeamRules({ teamId, isLeader }: Props) {
  const [message, setMessage] = useState("");
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["mine", "rules", teamId],
    queryFn: async () => {
      const { data, error } = await db.from("team_rules").select("*").eq("team_id", teamId).maybeSingle();
      if (error) throw error;
      return data as Record<string, string> | null;
    },
  });

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const { error } = await db.from("team_rules").upsert({ team_id: teamId, ...values });
    setMessage(error ? error.message : "Saved.");
    await refetch();
  }

  if (isPending) return <p>Loading...</p>;
  if (error) return <p role="alert">Could not load team rules.</p>;
  return (
    <form onSubmit={save} className="surface space-y-4 p-6">
      {sections.map(([key, label]) => (
        <label key={key} className="block font-semibold">{label}
          {isLeader ? <textarea name={key} dir="auto" defaultValue={data?.[key]} className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 font-normal" /> : <p dir="auto" className="whitespace-pre-wrap font-normal text-muted-foreground">{data?.[key] || "Not set yet."}</p>}
        </label>
      ))}
      {isLeader && <button className="rounded-xl bg-cta px-4 py-2 font-semibold text-cta-foreground">Save rules</button>}
      <p role="status">{message}</p>
    </form>
  );
}

export function Activity({ teamId, uid }: Props) {
  const { data, isPending, error } = useQuery({
    queryKey: ["mine", "activity", teamId],
    refetchInterval: 5000,
    queryFn: async () => {
      const [tasks, decisions] = await Promise.all([
        supabase.from("tasks").select("*").eq("team_id", teamId),
        db.from("decisions").select("id, question, created_at").eq("team_id", teamId),
      ]);
      if (tasks.error) throw tasks.error;
      const events = [
        ...tasks.data.map((t) => ({ at: t.created_at, text: `Task created: ${t.title}` })),
        ...tasks.data.filter((t) => t.completed_at).map((t) => ({ at: t.completed_at!, text: `Task completed: ${t.title}` })),
        ...((decisions.data ?? []) as any[]).map((d) => ({ at: d.created_at as string, text: `Poll opened: ${d.question}` })),
      ].sort((a, b) => b.at.localeCompare(a.at));
      return { events: events.slice(0, 15), mine: tasks.data.filter((t) => t.assignee_id === uid) };
    },
  });
  if (isPending) return <p>Loading...</p>;
  if (error) return <p role="alert">Could not load activity.</p>;
  const done = data.mine.filter((t) => t.status === "completed");
  const current = data.mine.filter((t) => t.status !== "completed");
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="surface p-5">
        <h3 className="font-bold">My contribution</h3>
        <p className="mt-2">{done.length} of {data.mine.length} assigned tasks completed</p>
        <h4 className="mt-4 font-semibold">Working on</h4>
        {current.length === 0 && <p>Nothing open.</p>}
        {current.map((t) => <p key={t.id} dir="auto">{t.title}</p>)}
        <h4 className="mt-4 font-semibold">Completed</h4>
        {done.length === 0 && <p>Nothing yet.</p>}
        {done.map((t) => <p key={t.id} dir="auto">{t.title} · {t.completed_at?.slice(0, 10)}</p>)}
      </section>
      <section className="surface p-5">
        <h3 className="font-bold">Recent team activity</h3>
        {data.events.length === 0 && <p className="mt-2">No activity yet.</p>}
        {data.events.map((e) => <p key={e.at + e.text} dir="auto" className="mt-2">{e.at.slice(0, 10)} · {e.text}</p>)}
      </section>
    </div>
  );
}
