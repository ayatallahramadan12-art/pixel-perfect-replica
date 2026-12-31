import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Layout, Tags } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/teams")({ component: Teams });

function Teams() {
  const [q, setQ] = useState("");
  const { data, isPending, error } = useQuery({
    queryKey: ["teams"],
    queryFn: async () => {
      const { data, error } = await supabase.from("teams").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const shown = (data ?? []).filter((t) => `${t.name} ${t.category} ${t.status} ${t.required_skills?.join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Layout>
      <div className="page py-10">
        <h1 className="text-3xl font-bold">Explore Teams</h1>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, category, skill or status" className="my-6 w-full rounded-full border border-input bg-card px-5 py-3" />
        {isPending && <p>Loading...</p>}
        {error && <p role="alert">Could not load teams.</p>}
        {data && shown.length === 0 && <p>No teams found.</p>}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((t) => (
            <Link key={t.id} to="/team/$id" params={{ id: t.id }} className="surface surface-hover block p-6">
              <span className="eyebrow text-muted-foreground">{t.category}</span>
              <h2 className="mt-2 text-xl font-bold">{t.name}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t.description}</p>
              <Tags items={t.required_skills} />
              <p className="mt-4 text-sm font-semibold">{t.members_needed} members needed · {t.status.replace("_", " ")}</p>
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
}
