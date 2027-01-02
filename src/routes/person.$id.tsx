import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ConnectButton } from "@/components/connect-button";
import { Layout, Tags } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/person/$id")({ component: Person });

function Person() {
  const { id } = Route.useParams();
  const { data: p, isPending } = useQuery({
    queryKey: ["person", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*, team_members!team_members_user_id_fkey(teams(id, name, project_title))").eq("id", id).single();
      if (error) throw error;
      return data as any;
    },
  });
  if (!p) return <Layout><p className="page py-10">{isPending ? "Loading..." : "This profile could not be loaded."}</p></Layout>;
  const links = [["GitHub", p.github_url], ["LinkedIn", p.linkedin_url]].filter(([, url]) => /^https?:/i.test(url ?? ""));
  const teams = p.team_members.flatMap((m: any) => (m.teams ? [m.teams] : []));
  const block = (title: string, text?: string) => text ? (
    <section className="border-t border-primary/15 py-6">
      <h2 className="text-xl font-bold">{title}</h2>
      <p dir="auto" className="mt-2 whitespace-pre-wrap text-muted-foreground">{text}</p>
    </section>
  ) : null;

  return (
    <Layout>
      <div className="h-40 bg-primary-deep" />
      <div className="page max-w-4xl pb-16">
        <div className="-mt-16 flex flex-wrap items-end justify-between gap-4">
          {p.avatar_url ? <img src={p.avatar_url} alt="" className="h-32 w-32 rounded-full border-4 border-card object-cover" /> : <div aria-hidden="true" className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-card bg-cta text-5xl font-extrabold text-cta-foreground">{p.full_name.charAt(0).toUpperCase()}</div>}
          <div className="flex flex-wrap gap-3">
            <ConnectButton personId={p.id} />
            {links.map(([label, url]) => <a key={label} href={url!} target="_blank" rel="noreferrer" className="rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary">{label}</a>)}
          </div>
        </div>
        <h1 dir="auto" className="mt-4 text-4xl font-extrabold">{p.full_name}</h1>
        {p.headline && <p dir="auto" className="text-xl text-primary">{p.headline}</p>}
        {p.availability && <p className="mt-2 inline-block rounded-full bg-mint-soft px-4 py-1 text-sm font-semibold">{p.availability}</p>}
        <div className="mt-8 grid gap-10 md:grid-cols-[2fr_1fr]">
          <div>
            {block("About", p.bio)}
            {block("Experience", p.experience)}
            {block("Education", p.education)}
            {block("Previous projects", p.previous_projects?.join(", "))}
          </div>
          <aside>
            <h2 className="font-bold">Skills</h2>
            <Tags items={p.skills} />
            <h2 className="mt-6 font-bold">Interests</h2>
            <Tags items={p.interests} />
            <h2 className="mt-6 font-bold">Teams</h2>
            {teams.length === 0 && <p className="mt-2 text-muted-foreground">Not in a team yet.</p>}
            {teams.map((t: any) => <Link key={t.id} to="/team/$id" params={{ id: t.id }} className="mt-2 block rounded-xl border p-3"><span dir="auto" className="block font-semibold">{t.name}</span><span dir="auto" className="text-sm text-muted-foreground">{t.project_title}</span></Link>)}
          </aside>
        </div>
      </div>
    </Layout>
  );
}
