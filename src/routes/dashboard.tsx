import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Layout } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dashboard")({ component: Dashboard });

const sections = ["My Teams", "My Projects", "Requests", "Tasks and Progress", "People"];
const row = "flex flex-wrap items-center justify-between gap-3 border-b border-primary/15 py-5";

function Dashboard() {
  const [section, setSection] = useState(sections[0]);
  const { data, isPending, error } = useQuery({
    queryKey: ["mine", "dashboard"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getSession();
      const uid = auth.session?.user.id;
      if (!uid) return null;
      const [teams, tasks, requests, people] = await Promise.all([
        supabase.from("team_members").select("team_id, teams(*)").eq("user_id", uid),
        supabase.from("tasks").select("*").eq("assignee_id", uid),
        supabase.from("join_requests").select("*, teams(name), profiles!join_requests_user_id_fkey(full_name)").eq("status", "pending"),
        supabase.from("profiles").select("id, full_name, skills").limit(50),
      ]);
      const failed = teams.error ?? tasks.error ?? requests.error ?? people.error;
      if (failed) throw failed;
      const mySkills = people.data?.find((p) => p.id === uid)?.skills.map((s) => s.toLowerCase()) ?? [];
      const shared = (skills: string[]) => skills.filter((s) => mySkills.includes(s.toLowerCase())).length;
      return {
        uid,
        teams: teams.data ?? [],
        tasks: tasks.data ?? [],
        requests: requests.data ?? [],
        people: (people.data ?? []).filter((p) => p.id !== uid).sort((a, b) => shared(b.skills) - shared(a.skills)).slice(0, 5),
      };
    },
  });

  const led = data?.teams.filter((t) => t.teams?.leader_id === data.uid) ?? [];
  const done = data?.tasks.filter((t) => t.status === "completed").length ?? 0;
  const percent = data?.tasks.length ? Math.round((done / data.tasks.length) * 100) : 0;
  const teamList = (list: NonNullable<typeof data>["teams"], empty: string) => list.length === 0 ? <p className="py-5">{empty}</p> : list.map((t) => (
    <div key={t.team_id} className={row}>
      <div>
        <p dir="auto" className="text-2xl font-bold">{t.teams?.name}</p>
        <p dir="auto" className="text-muted-foreground">{t.teams?.project_title}</p>
      </div>
      <Link to="/team/$id" params={{ id: t.team_id }} className="font-semibold underline">Open</Link>
    </div>
  ));

  return (
    <Layout>
      <div className="page grid gap-10 py-10 md:grid-cols-[14rem_1fr]">
        <aside>
          <h1 className="text-2xl font-extrabold">Your Creative Space</h1>
          <nav className="mt-6 flex gap-2 overflow-x-auto md:flex-col">
            {sections.map((s) => <button key={s} onClick={() => setSection(s)} aria-current={section === s} className={`whitespace-nowrap border-l-4 px-4 py-2 text-left font-semibold ${section === s ? "border-mint bg-mint-soft" : "border-transparent"}`}>{s}</button>)}
            <Link to="/workspace" className="whitespace-nowrap px-5 py-2 font-semibold underline">Team workspace</Link>
          </nav>
        </aside>
        <section>
          <h2 className="text-4xl font-extrabold">{section}</h2>
          {isPending && <p className="py-5">Loading...</p>}
          {error && <p role="alert" className="py-5">Could not load your dashboard.</p>}
          {data === null && <p className="py-5"><Link to="/auth" className="underline">Log in to see your space</Link></p>}
          {data && section === "My Teams" && teamList(data.teams, "You have not joined a team yet.")}
          {data && section === "My Projects" && teamList(led, "You have not created a project yet.")}
          {data && section === "Requests" && (data.requests.length === 0 ? <p className="py-5">No pending requests.</p> : data.requests.map((r) => (
            <div key={r.id} className={row}>
              <p>{r.user_id === data.uid ? `You asked to join ${r.teams?.name}` : `${r.profiles?.full_name} wants to join ${r.teams?.name}`} as {r.desired_role}</p>
              <Link to="/team/$id" params={{ id: r.team_id }} className="font-semibold underline">{r.user_id === data.uid ? "View" : "Review"}</Link>
            </div>
          )))}
          {data && section === "Tasks and Progress" && (
            <>
              <p className="mt-5 text-7xl font-extrabold text-primary">{percent}%</p>
              <p>{done} of {data.tasks.length} tasks completed</p>
              {data.tasks.filter((t) => t.status !== "completed").map((t) => (
                <div key={t.id} className={row}><p dir="auto" className="font-semibold">{t.title}</p><p>{t.due_date ?? "No deadline"}</p></div>
              ))}
            </>
          )}
          {data && section === "People" && data.people.map((p) => (
            <div key={p.id} className={row}>
              <div><p dir="auto" className="text-xl font-bold">{p.full_name}</p><p className="text-muted-foreground">{p.skills.join(", ")}</p></div>
              <Link to="/people" className="font-semibold underline">Find Teammates</Link>
            </div>
          ))}
        </section>
      </div>
    </Layout>
  );
}
