import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Layout } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/for-you")({ component: ForYou });

// some tables are not in the generated types yet
const db = supabase as any;
const tabs = ["Notifications", "Matches", "Portfolio"];
const row = "flex flex-wrap items-center justify-between gap-3 border-b border-primary/15 py-4";

function ForYou() {
  const [tab, setTab] = useState(tabs[0]);
  const { data, isPending, error } = useQuery({
    queryKey: ["mine", "for-you"],
    refetchInterval: 10000,
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getSession();
      const uid = auth.session?.user.id;
      if (!uid) return null;
      const [profile, teams, memberships, requests, tasks, records, connections] = await Promise.all([
        db.from("profiles").select("*").eq("id", uid).single(),
        db.from("teams").select("*"),
        db.from("team_members").select("team_id").eq("user_id", uid),
        db.from("join_requests").select("*, teams(name, leader_id), profiles!join_requests_user_id_fkey(full_name)"),
        db.from("tasks").select("*").eq("assignee_id", uid).neq("status", "completed"),
        db.from("contribution_records").select("*, teams(name)").eq("user_id", uid).order("completed_at", { ascending: false }),
        db.from("connections").select("*").eq("recipient_id", uid).eq("status", "pending"),
      ]);
      const failed = profile.error ?? teams.error ?? memberships.error;
      if (failed) throw failed;

      const notes: { key: string; text: string; to: "/dashboard" | "/workspace" | "/network" }[] = [
        ...((requests.data ?? []) as any[]).flatMap((r) => {
          if (r.user_id === uid) return r.status === "pending" ? [] : [{ key: r.id, text: `Your request to join ${r.teams?.name} was ${r.status}.`, to: "/dashboard" as const }];
          return r.status === "pending" && r.teams?.leader_id === uid ? [{ key: r.id, text: `${r.profiles?.full_name} wants to join ${r.teams.name}.`, to: "/dashboard" as const }] : [];
        }),
        ...((connections.data ?? []) as any[]).map((c) => ({ key: c.id, text: "You have a new connection request.", to: "/network" as const })),
        ...((tasks.data ?? []) as any[]).map((t) => ({ key: t.id, text: `Open task: ${t.title}${t.due_date ? `, due ${t.due_date}` : ""}`, to: "/workspace" as const })),
      ];

      const skills: string[] = profile.data.skills.map((s: string) => s.toLowerCase());
      const joined = new Set((memberships.data as any[]).map((m) => m.team_id));
      const matches = (teams.data as any[])
        .filter((t) => t.status === "recruiting" && !joined.has(t.id))
        .map((t) => ({ ...t, shared: t.required_skills.filter((s: string) => skills.includes(s.toLowerCase())) }))
        .filter((t) => t.shared.length > 0)
        .sort((a, b) => b.shared.length - a.shared.length);

      return { profile: profile.data, notes, matches, records: (records.data ?? []) as any[] };
    },
  });

  return (
    <Layout>
      <div className="page max-w-3xl py-10">
        <h1 className="text-4xl font-extrabold print:hidden">For You</h1>
        <div className="my-6 flex flex-wrap gap-2 print:hidden">
          {tabs.map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-xl px-4 py-2 font-semibold ${tab === t ? "bg-primary text-primary-foreground" : "bg-mint-soft"}`}>{t}{t === "Notifications" && data?.notes.length ? ` (${data.notes.length})` : ""}</button>)}
        </div>
        {isPending && <p>Loading...</p>}
        {error && <p role="alert">Could not load this page.</p>}
        {data === null && <Link to="/auth" className="underline">Log in to see your updates</Link>}

        {data && tab === "Notifications" && (
          <>
            {data.notes.length === 0 && <p>You are all caught up.</p>}
            {data.notes.map((n) => <div key={n.key} className={row}><p dir="auto">{n.text}</p><Link to={n.to} className="font-semibold underline">Open</Link></div>)}
          </>
        )}

        {data && tab === "Matches" && (
          <>
            {data.matches.length === 0 && <p>No matches yet. Add more skills in <Link to="/profile" className="underline">your profile</Link>.</p>}
            {data.matches.map((t) => (
              <div key={t.id} className={row}>
                <div><p dir="auto" className="text-xl font-bold">{t.name}</p><p className="text-muted-foreground">Needs your skills: {t.shared.join(", ")}</p></div>
                <Link to="/team/$id" params={{ id: t.id }} className="rounded-xl bg-cta px-4 py-2 font-semibold text-cta-foreground">View team</Link>
              </div>
            ))}
          </>
        )}

        {data && tab === "Portfolio" && (
          <section className="surface p-8">
            <h2 dir="auto" className="text-3xl font-extrabold">{data.profile.full_name}</h2>
            <p dir="auto" className="text-muted-foreground">{data.profile.bio}</p>
            <p className="mt-3"><span className="font-bold">Skills:</span> {data.profile.skills.join(", ")}</p>
            <h3 className="mt-6 text-xl font-bold">Completed work ({data.records.length})</h3>
            {data.records.length === 0 && <p className="mt-2">Completed tasks will appear here.</p>}
            {data.records.map((r) => <div key={r.id} className={row}><p dir="auto">{r.task_title}</p><p className="text-sm">{r.teams?.name} · {r.completed_at.slice(0, 10)}</p></div>)}
            <button onClick={() => window.print()} className="mt-6 rounded-xl bg-cta px-5 py-3 font-semibold text-cta-foreground print:hidden">Print or save as PDF</button>
          </section>
        )}
      </div>
    </Layout>
  );
}
