import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

// new tables are not in the generated types yet
const db = supabase as any;
const field = "w-full rounded-xl border border-input bg-card px-3 py-2";
const btn = "rounded-xl bg-cta px-4 py-2 font-semibold text-cta-foreground";
const sections = [["communication", "Communication rules"], ["meetings", "Meeting schedule"], ["decisions", "Decision-making rules"], ["commitment", "Commitment guidelines"]] as const;
type Props = { teamId: string; uid: string; isLeader: boolean };

export function TeamRules({ teamId, isLeader }: Props) {
  const [message, setMessage] = useState("");
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["mine", "rules", teamId],
    queryFn: async () => {
      const [rules, members] = await Promise.all([
        db.from("team_rules").select("*").eq("team_id", teamId).maybeSingle(),
        supabase.from("team_members").select("*, profiles!team_members_user_id_fkey(full_name)").eq("team_id", teamId),
      ]);
      const failed = rules.error ?? members.error;
      if (failed) throw failed;
      return { rules: rules.data as Record<string, string> | null, members: members.data ?? [] };
    },
  });

  async function run(action: PromiseLike<{ error: { message: string } | null }>) {
    const result = await action;
    setMessage(result.error ? result.error.message : "Saved.");
    await refetch();
  }

  if (isPending) return <p>Loading...</p>;
  if (error) return <p role="alert">Could not load team rules.</p>;

  return (
    <div className="space-y-4">
      <p role="status">{message}</p>
      <section className="surface space-y-3 p-6">
        <h3 className="font-bold">Responsibilities and hours</h3>
        {data.members.map((m) => isLeader ? (
          <form key={m.id} className="grid items-center gap-2 md:grid-cols-4" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); void run(db.rpc("update_member_role", { p_member_id: m.id, p_responsibility: String(f.get("responsibility")), p_weekly_hours: Number(f.get("hours")) || null })); }}>
            <p className="font-semibold">{m.profiles?.full_name}</p>
            <input name="responsibility" dir="auto" maxLength={80} defaultValue={m.responsibility} placeholder="Responsibility" className={field} />
            <input name="hours" type="number" min={0} max={80} defaultValue={m.weekly_hours ?? ""} placeholder="Hours per week" className={field} />
            <button className={btn}>Save</button>
          </form>
        ) : (
          <p key={m.id}>{m.profiles?.full_name} · {m.responsibility || m.role} · {m.weekly_hours ?? "not set"} hours</p>
        ))}
      </section>
      <form className="surface space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); void run(db.from("team_rules").upsert({ team_id: teamId, ...Object.fromEntries(new FormData(e.currentTarget)) })); }}>
        {sections.map(([key, label]) => (
          <label key={key} className="block font-semibold">{label}
            {isLeader ? <textarea name={key} dir="auto" defaultValue={data.rules?.[key]} className={`${field} mt-1 font-normal`} /> : <p dir="auto" className="whitespace-pre-wrap font-normal text-muted-foreground">{data.rules?.[key] || "Not set yet."}</p>}
          </label>
        ))}
        {isLeader && <button className={btn}>Save rules</button>}
      </form>
    </div>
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
