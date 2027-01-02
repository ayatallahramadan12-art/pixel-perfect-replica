import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ConnectButton } from "@/components/connect-button";
import { Layout, Tags } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/people")({ component: People });

const field = "mt-2 w-full rounded-xl border border-input bg-card px-4 py-3 font-normal";
const empty = { q: "", skill: "", interest: "" };

function People() {
  const [f, setF] = useState(empty);
  const { data = [], isPending, error } = useQuery({
    queryKey: ["people-with-teams"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*, team_members!team_members_user_id_fkey(teams(id, name))").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const unique = (items: string[]) => [...new Set(items)].sort();
  const shown = data.filter((p) =>
    `${p.full_name} ${p.bio} ${p.skills.join(" ")}`.toLowerCase().includes(f.q.toLowerCase()) &&
    (!f.skill || p.skills.includes(f.skill)) &&
    (!f.interest || p.interests.includes(f.interest)));
  const select = (key: "skill" | "interest", label: string, all: string, options: string[]) => (
    <label className="text-sm font-semibold">{label}
      <select value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} className={field}>
        <option value="">{all}</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );

  return (
    <Layout>
      <div className="page py-10">
        <h1>Find Teammates</h1>
        <div className="mb-5 text-right">
          <Link to="/network" className="inline-block rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">My Network</Link>
        </div>
        <div className="surface grid gap-4 p-5 md:grid-cols-3">
          <label className="text-sm font-semibold">Search
            <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Name, skill or bio" className={field} />
          </label>
          {select("skill", "Skill", "All skills", unique(data.flatMap((p) => p.skills)))}
          {select("interest", "Interest", "All interests", unique(data.flatMap((p) => p.interests)))}
        </div>
        <p className="my-6 font-semibold text-muted-foreground">{isPending ? "Loading people..." : error ? "Could not load people." : `${shown.length} people found`}</p>
        {!isPending && !error && shown.length === 0 && (
          <div className="surface p-10 text-center">
            <p className="mb-4">No one matches these filters.</p>
            <button onClick={() => setF(empty)} className="underline">Clear filters</button>
          </div>
        )}
        <div className="grid gap-5 lg:grid-cols-2">
          {shown.map((p) => {
            const links = [["GitHub", p.github_url], ["LinkedIn", p.linkedin_url]].filter(([, url]) => /^https?:/i.test(url ?? ""));
            const teams = p.team_members.flatMap((m) => (m.teams ? [m.teams] : []));
            return (
              <article key={p.id} className="surface surface-hover flex flex-col gap-5 p-6 sm:flex-row">
                {p.avatar_url ? <img src={p.avatar_url} alt="" className="h-24 w-24 shrink-0 rounded-2xl object-cover" /> : <div aria-hidden="true" className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-primary text-4xl font-bold text-primary-foreground">{p.full_name.charAt(0).toUpperCase()}</div>}
                <div className="min-w-0 flex-1">
                  <h2 dir="auto" className="text-2xl font-bold">{p.full_name}</h2>
                  <p dir="auto" className="mt-1 text-muted-foreground">{p.bio || "No bio yet."}</p>
                  <Tags items={p.skills} />
                  {p.interests.length > 0 && <p className="mt-3 text-sm"><span className="font-semibold">Interested in:</span> {p.interests.join(", ")}</p>}
                  {(p.previous_projects?.length ?? 0) > 0 && <p className="mt-1 text-sm"><span className="font-semibold">Previous projects:</span> {p.previous_projects?.join(", ")}</p>}
                  {teams.length > 0 && (
                    <p className="mt-1 text-sm"><span className="font-semibold">Teams:</span> {teams.map((t) => <Link key={t.id} to="/team/$id" params={{ id: t.id }} className="mr-2 underline">{t.name}</Link>)}</p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <ConnectButton personId={p.id} />
                    {links.map(([label, url]) => <a key={label} href={url!} target="_blank" rel="noreferrer" className="rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary">{label}</a>)}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
