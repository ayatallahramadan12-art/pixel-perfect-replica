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
    queryKey: ["people"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });
  const unique = (items: string[]) => [...new Set(items)].sort();
  const shown = data.filter((p) =>
    `${p.full_name} ${p.bio} ${p.headline ?? ""} ${p.skills.join(" ")}`.toLowerCase().includes(f.q.toLowerCase()) &&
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
        {!isPending && !error && shown.length === 0 && <button onClick={() => setF(empty)} className="underline">Clear filters</button>}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <article key={p.id} className="surface surface-hover flex flex-col overflow-hidden text-center">
              <div className="h-20 bg-primary-deep" />
              <div className="flex flex-1 flex-col items-center px-5 pb-6">
                {p.avatar_url ? <img src={p.avatar_url} alt="" className="-mt-10 h-20 w-20 rounded-full border-4 border-card object-cover" /> : <div aria-hidden="true" className="-mt-10 flex h-20 w-20 items-center justify-center rounded-full border-4 border-card bg-cta text-3xl font-extrabold text-cta-foreground">{p.full_name.charAt(0).toUpperCase()}</div>}
                <h2 dir="auto" className="mt-3 text-xl font-bold">{p.full_name}</h2>
                <p dir="auto" className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.headline || p.bio}</p>
                {p.availability && <p className="mt-2 text-sm font-semibold text-primary">{p.availability}</p>}
                <Tags items={p.skills.slice(0, 4)} />
                <div className="mt-auto flex flex-wrap justify-center gap-2 pt-5">
                  <Link to="/person/$id" params={{ id: p.id }} className="rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary">View profile</Link>
                  <ConnectButton personId={p.id} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </Layout>
  );
}
