import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Layout, Tags } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/people")({ component: People });

function People() {
  const [q, setQ] = useState("");
  const { data, isPending, error } = useQuery({
    queryKey: ["people"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const shown = (data ?? []).filter((p) => `${p.full_name} ${p.skills?.join(" ")} ${p.interests?.join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Layout>
      <div className="page py-10">
        <h1 className="text-3xl font-bold">Find Teammates</h1>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, skill or interest" className="my-6 w-full rounded-full border border-input bg-card px-5 py-3" />
        {isPending && <p>Loading...</p>}
        {error && <p role="alert">Could not load people.</p>}
        {data && shown.length === 0 && <p>No people found.</p>}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <article key={p.id} className="surface surface-hover p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">{p.full_name.charAt(0).toUpperCase()}</div>
              <h2 className="mt-3 text-xl font-bold">{p.full_name}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{p.bio}</p>
              <Tags items={p.skills} />
              <Tags items={p.interests} />
            </article>
          ))}
        </div>
      </div>
    </Layout>
  );
}
