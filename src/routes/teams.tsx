import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Layout } from "@/components/layout";
import { TeamCircle } from "@/components/team-circle";
import { useTeams } from "@/components/team-card";

export const Route = createFileRoute("/teams")({ component: Teams });

const field = "w-full border-b-2 border-primary bg-transparent py-3";

function Teams() {
  const [f, setF] = useState({ q: "", category: "", skill: "", status: "", open: "" });
  const { data = [], isPending, error } = useTeams();
  const unique = (items: string[]) => [...new Set(items)].sort();
  const shown = data.filter((t) =>
    `${t.name} ${t.project_title} ${t.required_skills.join(" ")}`.toLowerCase().includes(f.q.toLowerCase()) &&
    (!f.category || t.category === f.category) &&
    (!f.skill || t.required_skills.includes(f.skill)) &&
    (!f.status || t.status === f.status) &&
    (!f.open || t.open_roles.length > 0));
  const select = (key: keyof typeof f, all: string, options: string[]) => (
    <select aria-label={all} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} className={field}>
      <option value="">{all}</option>
      {options.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}
    </select>
  );

  return (
    <Layout>
      <div className="page py-12">
        <h1 className="text-5xl font-extrabold leading-none sm:text-8xl">Ideas Looking<br />For People</h1>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Search" aria-label="Search" className={field} />
          {select("category", "All categories", unique(data.map((t) => t.category)))}
          {select("skill", "All skills", unique(data.flatMap((t) => t.required_skills)))}
          {select("status", "All statuses", ["recruiting", "in_progress", "completed"])}
          {select("open", "Any availability", ["open places"])}
        </div>
        {isPending && <p className="py-10">Loading projects...</p>}
        {error && <p role="alert" className="py-10">Could not load projects.</p>}
        {!isPending && !error && shown.length === 0 && <p className="py-10">No projects match these filters.</p>}
        {shown.map((t, i) => (
          <article key={t.id} className="grid items-center gap-8 border-b border-primary/20 py-16 md:grid-cols-12">
            <div className={`md:col-span-7 ${i % 2 ? "md:order-2" : ""}`}>
              <p aria-hidden="true" className="text-8xl font-extrabold leading-none text-mint sm:text-9xl">{String(i + 1).padStart(2, "0")}</p>
              <h2 dir="auto" className="mt-4 text-4xl font-extrabold sm:text-6xl">{t.name}</h2>
              <p dir="auto" className="mt-4 max-w-xl text-lg text-muted-foreground">{t.description || t.project_title}</p>
              <p className="mt-6"><span className="font-bold">Skills needed:</span> {t.required_skills.join(", ") || "Open to all"}</p>
              <p className="mt-1"><span className="font-bold">Open places:</span> {t.open_roles.length} · {t.category} · {t.status.replace("_", " ")}</p>
              <Link to="/team/$id" params={{ id: t.id }} className="mt-8 inline-block bg-cta px-8 py-4 font-bold text-cta-foreground">Be Part of It</Link>
            </div>
            <div className="bg-mint-soft p-4 md:col-span-5">
              <TeamCircle project={t.name} members={t.team_members.map((m) => ({ name: m.profiles?.full_name ?? "Member", label: "Member" }))} missing={t.open_roles} />
            </div>
          </article>
        ))}
      </div>
    </Layout>
  );
}
