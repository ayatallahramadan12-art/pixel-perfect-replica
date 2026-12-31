import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Layout, Tags } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/teams")({ component: Teams });

const field = "mt-2 w-full rounded-xl border border-input bg-card px-4 py-3 font-normal";

function Teams() {
  const [f, setF] = useState({ q: "", category: "", skill: "", open: "", status: "" });
  const { data = [], isPending, error } = useQuery({
    queryKey: ["teams"],
    queryFn: async () => {
      const { data, error } = await supabase.from("teams").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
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
      <div className="page py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-5xl font-extrabold">Explore Teams</h1>
            <p className="mt-4 text-lg text-muted-foreground">Find a project you care about and a team that could use what you bring.</p>
          </div>
          <Link to="/create-team" className="rounded-xl bg-cta px-5 py-4 font-semibold text-cta-foreground">Create a Team →</Link>
        </div>
        <div className="surface mt-8 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-sm font-semibold">Search teams
            <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Project, team, or skill" className={field} />
          </label>
          {select("category", "Category", "All categories", unique(data.map((t) => t.category)))}
          {select("skill", "Required skill", "All skills", unique(data.flatMap((t) => t.required_skills)))}
          {select("open", "Availability", "Any availability", ["open roles"])}
          {select("status", "Status", "All statuses", ["recruiting", "in_progress", "completed"])}
        </div>
        <p className="my-6 font-semibold text-muted-foreground">{isPending ? "Loading..." : error ? "Could not load teams." : `${shown.length} teams found`}</p>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((t) => (
            <Link key={t.id} to="/team/$id" params={{ id: t.id }} className="surface surface-hover block p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-soft text-2xl font-bold text-primary">{t.name.charAt(0)}</span>
                <span className="rounded-full bg-mint-soft px-4 py-1 text-sm font-semibold capitalize text-primary">{t.status.replace("_", " ")}</span>
              </div>
              <p className="mt-6 font-semibold text-primary">{t.category}</p>
              <h2 className="mt-2 text-2xl font-bold">{t.name}</h2>
              <p className="mt-1 font-semibold">{t.project_title}</p>
              <p className="mt-3 text-muted-foreground">{t.description}</p>
              <Tags items={t.required_skills} />
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
}
