import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Layout } from "@/components/layout";
import { useTeams } from "@/components/team-card";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Mosh-Lwahdak | Great Ideas Need Great People" }] }),
  component: Index,
});

// Photos by Vitaly Gariev on Unsplash (Unsplash License)
const img = (id: string) => `https://images.unsplash.com/photo-${id}?fm=jpg&q=75&w=1400&auto=format&fit=crop`;
const primary = "inline-block bg-[#0F4C45] px-8 py-4 font-semibold text-[#F7F8F4] transition-colors hover:bg-[#14231F]";
const underline = "font-semibold underline decoration-2 underline-offset-8 hover:decoration-[#5CC8A1]";
const row = "group grid gap-2 border-t border-[#14231F]/20 py-7 transition-colors hover:bg-[#C7F464] md:grid-cols-12 md:items-baseline md:px-4";

const steps = [
  ["Find your people", "Search by what someone can do and what they care about."],
  ["Agree how you’ll work", "Roles, weekly hours and milestones, written down together."],
  ["Keep it moving", "Tasks, meetings, chat and decisions in one team space."],
];

function Index() {
  const { data: teams = [] } = useTeams();
  const { data: people = [] } = useQuery({
    queryKey: ["home-people"],
    queryFn: async () => (await supabase.from("profiles").select("id, full_name, skills").order("created_at", { ascending: false }).limit(5)).data ?? [],
  });

  return (
    <Layout>
      <section className="page pb-24 pt-10 md:pt-20">
        <h1 className="font-display text-[14vw] font-extrabold leading-[0.88] tracking-tight md:text-[8.5rem]">
          Great Ideas<br /><span className="md:pl-[18%]">Need Great</span><br />People.
        </h1>
        <div className="mt-10 grid gap-8 md:grid-cols-12">
          <div className="md:col-span-4 md:pt-24">
            <p className="text-xl leading-relaxed">From a simple idea to a team that makes it happen. Find your people and build something meaningful.</p>
            <div className="mt-8 flex flex-wrap items-center gap-7">
              <Link to="/teams" className={primary}>Explore Teams</Link>
              <Link to="/create-team" className={underline}>Create a Project</Link>
            </div>
          </div>
          <div className="relative md:col-span-8">
            <img src={img("1758270705317-3ef6142d306f")} alt="Students working together around a laptop" className="aspect-[4/3] w-full object-cover" />
            <p className="absolute bottom-0 left-0 max-w-[16rem] bg-[#C7F464] p-5 text-lg font-semibold leading-snug md:-left-16">You bring one skill. A team needs exactly that.</p>
          </div>
        </div>
      </section>

      <section id="how" className="bg-[#0F4C45] py-24 text-[#F7F8F4]">
        <div className="page grid gap-14 md:grid-cols-12">
          <img src={img("1758270705518-b61b40527e76")} alt="A group of students collaborating" loading="lazy" className="aspect-[3/4] w-full object-cover md:col-span-5 md:-mt-36" />
          <ol className="md:col-span-6 md:col-start-7">
            {steps.map(([title, text]) => (
              <li key={title} className="border-b border-[#F7F8F4]/25 py-9 first:pt-0 last:border-0">
                <p className="font-display text-4xl font-bold md:text-5xl">{title}</p>
                <p className="mt-3 max-w-md text-lg text-[#F7F8F4]/80">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {teams.length > 0 && (
        <section className="page py-24">
          <h2 className="font-display mb-10 text-5xl font-extrabold md:text-7xl">Projects with room for you</h2>
          {teams.slice(0, 4).map((t) => (
            <Link key={t.id} to="/team/$id" params={{ id: t.id }} className={row}>
              <span dir="auto" className="font-display text-3xl font-bold md:col-span-4">{t.name}</span>
              <span dir="auto" className="md:col-span-4">{t.project_title}</span>
              <span className="md:col-span-3">{t.open_roles.join(", ") || t.category}</span>
              <span className="font-semibold underline md:col-span-1 md:text-right">View</span>
            </Link>
          ))}
          <Link to="/teams" className={`${underline} mt-8 inline-block`}>See every project</Link>
        </section>
      )}

      <section className="bg-[#C7F464] py-24">
        <div className="page grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <h2 className="font-display text-5xl font-extrabold leading-none md:text-7xl">Who could you build with?</h2>
            <Link to="/people" className={`${primary} mt-8`}>Find Teammates</Link>
          </div>
          <ul className="md:col-span-6 md:col-start-7">
            {people.map((p, i) => (
              <li key={p.id} className={`border-b border-[#14231F]/25 py-4 ${i % 2 ? "md:pl-16" : ""}`}>
                <p dir="auto" className="font-display text-3xl font-bold">{p.full_name}</p>
                <p>{p.skills.join(", ")}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </Layout>
  );
}
