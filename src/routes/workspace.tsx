import { useQuery } from "@tanstack/react-query";
import { createFileRoute, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Layout } from "@/components/layout";
import { TeamChat } from "@/components/team-chat";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/workspace")({ component: Workspace });

const field = "w-full rounded-xl border border-input bg-card px-3 py-2";
const btn = "rounded-xl bg-cta px-4 py-2 font-semibold text-cta-foreground";
const columns = [["todo", "To Do"], ["in_progress", "In Progress"], ["completed", "Completed"]] as const;
const tabs = ["Overview", "Tasks", "Chat", "Meetings", "Agreement", "Links", "My History"];
const kinds = ["whatsapp", "discord", "drive", "github", "figma", "other"];

function Workspace() {
  const [selected, setSelected] = useState("");
  const [tab, setTab] = useState("Overview");
  const [message, setMessage] = useState("");
  const hash = useLocation({ select: (l) => l.hash });
  useEffect(() => {
    if (hash === "chat") setTab("Chat");
  }, [hash]);
  const mine = useQuery({
    queryKey: ["mine", "teams"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getSession();
      const uid = auth.session?.user.id;
      if (!uid) return null;
      const [teams, history] = await Promise.all([
        supabase.from("team_members").select("team_id, teams(*)").eq("user_id", uid),
        supabase.from("contribution_records").select("*, teams(name)").eq("user_id", uid).order("completed_at", { ascending: false }),
      ]);
      if (teams.error) throw teams.error;
      return { uid, teams: teams.data, history: history.data ?? [] };
    },
  });
  const teamId = selected || mine.data?.teams[0]?.team_id || "";
  const space = useQuery({
    queryKey: ["mine", "space", teamId],
    enabled: teamId !== "",
    queryFn: async () => {
      const [members, tasks, milestones, links] = await Promise.all([
        supabase.from("team_members").select("*, profiles!team_members_user_id_fkey(full_name)").eq("team_id", teamId),
        supabase.from("tasks").select("*").eq("team_id", teamId).order("created_at"),
        supabase.from("project_milestones").select("*").eq("team_id", teamId).order("due_date"),
        supabase.from("external_links").select("*").eq("team_id", teamId),
      ]);
      return { members: members.data ?? [], tasks: tasks.data ?? [], milestones: milestones.data ?? [], links: links.data ?? [] };
    },
  });

  async function run(action: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await action;
    setMessage(error ? error.message : "Saved.");
    await space.refetch();
    await mine.refetch();
  }

  function values(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as unknown as Record<"title" | "due" | "goal" | "description" | "assignee" | "kind" | "url", string>;
    e.currentTarget.reset();
    return data;
  }

  const team = mine.data?.teams.find((t) => t.team_id === teamId)?.teams;
  const uid = mine.data?.uid;
  const isLeader = team?.leader_id === uid;
  const members = space.data?.members ?? [];
  const tasks = space.data?.tasks ?? [];
  const milestones = space.data?.milestones ?? [];
  const links = (space.data?.links ?? []).filter((l) => !l.label.startsWith("Meeting: "));
  const done = tasks.filter((t) => t.status === "completed").length;
  const today = new Date().toISOString().slice(0, 10);
  const overdue = tasks.filter((t) => t.status !== "completed" && t.due_date && t.due_date < today).length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const nameOf = (id: string | null) => members.find((m) => m.user_id === id)?.profiles?.full_name ?? "Unassigned";

  return (
    <Layout>
      <div className="page space-y-5 py-8">
        <h1>Team Workspace</h1>
        {mine.isPending && <p>Loading...</p>}
        {mine.data === null && <a href="/auth" className="underline">Log in to see your workspace</a>}
        {mine.data && !team && <div className="surface p-8 text-center"><p className="mb-4">You are not in a team yet.</p><a href="/teams" className={btn}>Explore Teams</a></div>}
        {team && (
          <>
            <div className="surface flex flex-wrap items-center justify-between gap-4 p-5">
              <label className="font-semibold">Team
                <select value={teamId} onChange={(e) => { setSelected(e.target.value); setMessage(""); }} className={field}>
                  {mine.data!.teams.map((t) => <option key={t.team_id} value={t.team_id}>{t.teams?.name}</option>)}
                </select>
              </label>
              <div className="flex flex-wrap gap-1 rounded-xl bg-mint-soft p-1">
                {tabs.map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === t ? "bg-white shadow" : ""}`}>{t}</button>)}
              </div>
            </div>
            <p role="status">{message}</p>

            {(tab === "Chat" || tab === "Meetings") && (
              <div className={tab === "Chat" ? "[&>section:first-child]:hidden" : "[&>section:last-child]:hidden"}>
                <TeamChat key={teamId} teamId={teamId} uid={uid!} />
              </div>
            )}

            {tab === "Overview" && (
              <>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  {[["Progress", `${percent}%`], ["Completed", done], ["Pending", tasks.length - done], ["Overdue", overdue]].map(([label, value]) => (
                    <div key={label} className="surface p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="text-3xl font-extrabold text-primary">{value}</p></div>
                  ))}
                </div>
                <section className="surface p-6">
                  <h2 className="text-xl font-bold">{team.project_title}</h2>
                  <p className="mt-2">Goal: {team.goal || "not set"}</p>
                  <p>Deadline: {team.deadline ?? "not set"}</p>
                  <div className="mt-4 h-3 rounded-full bg-muted"><div className="h-3 rounded-full bg-mint" style={{ width: `${percent}%` }} /></div>
                  <h3 className="mt-6 font-bold">Members</h3>
                  {members.map((m) => <p key={m.id} className="mt-2">{m.profiles?.full_name} · {tasks.filter((t) => t.assignee_id === m.user_id && t.status === "completed").length} tasks done</p>)}
                </section>
              </>
            )}

            {tab === "Tasks" && (
              <>
                {isLeader && (
                  <form className="surface grid gap-2 p-5 md:grid-cols-5" onSubmit={(e) => { const v = values(e); void run(supabase.from("tasks").insert({ team_id: teamId, title: v.title, description: v.description, assignee_id: v.assignee || null, due_date: v.due || null })); }}>
                    <input name="title" required placeholder="Task title" className={field} />
                    <input name="description" placeholder="Description" className={field} />
                    <select name="assignee" className={field}>
                      <option value="">Unassigned</option>
                      {members.map((m) => <option key={m.id} value={m.user_id}>{m.profiles?.full_name}</option>)}
                    </select>
                    <input name="due" type="date" className={field} />
                    <button className={btn}>Add task</button>
                  </form>
                )}
                <div className="grid gap-4 md:grid-cols-3">
                  {columns.map(([status, title]) => (
                    <section key={status} className="rounded-2xl bg-mint-soft p-4">
                      <h2 className="font-bold">{title} ({tasks.filter((t) => t.status === status).length})</h2>
                      {tasks.filter((t) => t.status === status).map((t) => (
                        <article key={t.id} className="surface mt-3 p-4">
                          <p className="font-semibold">{t.title}</p>
                          <p className="text-sm text-muted-foreground">{t.description}</p>
                          <p className="mt-2 text-xs">{nameOf(t.assignee_id)} {t.due_date}</p>
                          {(isLeader || t.assignee_id === uid) && (
                            <select value={t.status} onChange={(e) => run(supabase.from("tasks").update({ status: e.target.value }).eq("id", t.id))} className={`${field} mt-2`}>
                              {columns.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                          )}
                        </article>
                      ))}
                    </section>
                  ))}
                </div>
              </>
            )}

            {tab === "Agreement" && (
              <section className="surface space-y-3 p-6">
                <h2 className="text-xl font-bold">Team Agreement</h2>
                {members.map((m) => <p key={m.id}>{m.profiles?.full_name} · {m.responsibility || m.role} · {m.weekly_hours ?? team.commitment_hours}h/week · {m.agreed_at ? "agreed" : "not agreed yet"}</p>)}
                <button className={btn} onClick={() => run(supabase.rpc("agree_to_team", { p_team_id: teamId }))}>I agree</button>
                <h3 className="pt-3 font-bold">Milestones</h3>
                {milestones.map((m) => <label key={m.id} className="flex gap-2"><input type="checkbox" checked={m.is_done} disabled={!isLeader} onChange={(e) => run(supabase.from("project_milestones").update({ is_done: e.target.checked }).eq("id", m.id))} />{m.title} {m.due_date}</label>)}
                {isLeader && (
                  <>
                    <form className="flex flex-wrap gap-2" onSubmit={(e) => { const v = values(e); void run(supabase.from("project_milestones").insert({ team_id: teamId, title: v.title, due_date: v.due || null })); }}>
                      <input name="title" required placeholder="New milestone" className={field} />
                      <input name="due" type="date" className={field} />
                      <button className={btn}>Add milestone</button>
                    </form>
                    <form className="flex flex-wrap gap-2" onSubmit={(e) => { const v = values(e); void run(supabase.from("teams").update({ goal: v.goal }).eq("id", teamId)); }}>
                      <input name="goal" required placeholder="Project objective" className={field} />
                      <button className={btn}>Save objective</button>
                    </form>
                  </>
                )}
              </section>
            )}

            {tab === "Links" && (
              <section className="surface space-y-3 p-6">
                <h2 className="text-xl font-bold">External Links</h2>
                {links.length === 0 && <p>No links yet.</p>}
                {links.filter((l) => /^https?:/i.test(l.url)).map((l) => <a key={l.id} href={l.url} target="_blank" rel="noreferrer" className="block rounded-xl border p-3 font-semibold capitalize">{l.label || l.kind} ↗</a>)}
                {isLeader && (
                  <form className="flex flex-wrap gap-2" onSubmit={(e) => { const v = values(e); void run(supabase.from("external_links").insert({ team_id: teamId, kind: v.kind, url: v.url, label: v.kind })); }}>
                    <select name="kind" className={field}>{kinds.map((k) => <option key={k}>{k}</option>)}</select>
                    <input name="url" type="url" pattern="https?://.*" required placeholder="https://..." className={field} />
                    <button className={btn}>Add link</button>
                  </form>
                )}
              </section>
            )}
          </>
        )}
        {mine.data && (tab === "My History" || !team) && (
          <section className="surface p-6">
            <h2 className="text-xl font-bold">My Contribution History</h2>
            {mine.data.history.length === 0 && <p>No completed tasks yet.</p>}
            {mine.data.history.map((h) => <p key={h.id} className="mt-2">{h.task_title} · {h.teams?.name} · {h.completed_at.slice(0, 10)}</p>)}
          </section>
        )}
      </div>
    </Layout>
  );
}
