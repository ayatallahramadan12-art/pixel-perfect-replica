import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Layout } from "@/components/layout";
import { TeamCard, useTeams } from "@/components/team-card";

export const Route = createFileRoute("/teams")({ component: Teams });

const field = "mt-2 w-full rounded-xl border border-input bg-card px-4 py-3 font-normal";

function Teams() {
  const [f, setF] = useState({ q: "", category: "", skill: "", open: "", status: "" });
  const { data = [], isPending, error } = useTeams();
  const unique = (items: string[]) => [...new Set(items)].sort();
  const shown = data.filter((t) =>
    `${t.name} ${t.project_title} ${t.required_skills.join(" ")}`.toLowerCase().includes(f.q.toLowerCase()) &&
    (!f.category || t.category === f.category) &&
    (!f.skill || t.required_skills.includes(f.skill)) &&
    (!f.open || t.open_roles.length > 0) &&
    (!f.status || t.status === f.status));
  const select = (key: keyof typeof f, label: string, all: string, options: string[]) => (
    <label className="text-sm font-semibold">{label}
      <select value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} className={field}>
        <option value="">{all}</option>
        {options.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}
      </select>
    </label>
  );

  return (
    <Layout>
      <div className="page py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold">Explore Teams</h1>
            <p className="mt-3 text-muted-foreground">Find a project that could use what you bring.</p>
          </div>
          <Link to="/create-team" className="rounded-xl bg-cta px-5 py-3 font-semibold text-cta-foreground">Create a Project</Link>
        </div>
        <div className="surface mt-8 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-sm font-semibold">Search
            <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Project, team or skill" className={field} />
          </label>
          {select("category", "Category", "All categories", unique(data.map((t) => t.category)))}
          {select("skill", "Skill", "All skills", unique(data.flatMap((t) => t.required_skills)))}
          {select("open", "Availability", "Any", ["open roles"])}
          {select("status", "Status", "All statuses", ["recruiting", "in_progress", "completed"])}
        </div>
        <p className="my-6 font-semibold text-muted-foreground">{isPending ? "Loading teams..." : error ? "Could not load teams." : `${shown.length} teams found`}</p>
        {!isPending && !error && shown.length === 0 && (
          <div className="surface p-10 text-center">
            <p className="mb-4">No teams match these filters.</p>
            <button onClick={() => setF({ q: "", category: "", skill: "", open: "", status: "" })} className="underline">Clear filters</button>
          </div>
        )}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((t) => <TeamCard key={t.id} team={t} />)}
        </div>
      </div>
    </Layout>
  );
}
