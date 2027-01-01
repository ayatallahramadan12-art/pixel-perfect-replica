import { createFileRoute, Link } from "@tanstack/react-router";
import { Rocket, Search, UsersRound } from "lucide-react";
import { useState } from "react";
import { Layout } from "@/components/layout";
import { TeamCard, useTeams } from "@/components/team-card";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Mosh-Lwahdak | You Don't Build Alone" }] }),
  component: Index,
});

// Photo by Vitaly Gariev on Unsplash (Unsplash License)
const hero = "https://images.unsplash.com/photo-1758270705317-3ef6142d306f?fm=jpg&q=70&w=1200&auto=format&fit=crop";
const outline = "rounded-xl border border-mint px-6 py-4 font-semibold";
const steps = [
  [Search, "Discover People", "Search by skill and interest.", "/people", "Find Teammates"],
  [UsersRound, "Build Your Team", "Create a project and choose the roles you need.", "/create-team", "Create a Project"],
  [Rocket, "Organize and Achieve", "Assign tasks, set deadlines and track progress.", "/workspace", "Open Workspace"],
] as const;

function Index() {
  const [active, setActive] = useState(0);
  const { data: teams = [] } = useTeams();
  const [, , text, to, label] = steps[active];

  return (
    <Layout>
      <section className="bg-primary-deep text-primary-foreground">
        <div className="page grid items-center gap-12 py-16 md:grid-cols-2">
          <div className="animate-rise">
            <h1 className="text-5xl font-extrabold leading-tight text-primary-foreground sm:text-6xl">You Don’t Build <span className="text-[#C7F464]">Alone.</span></h1>
            <p className="mt-5 max-w-lg text-lg opacity-90">Find the right people, build your team, and turn your ideas into real projects.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/teams" className="rounded-xl bg-cta px-6 py-4 font-semibold text-cta-foreground">Explore Teams</Link>
              <Link to="/people" className={outline}>Find Teammates</Link>
              <Link to="/create-team" className={outline}>Create a Project</Link>
            </div>
          </div>
          <img src={hero} alt="Students working together around a laptop" className="aspect-[4/3] w-full animate-rise rounded-3xl bg-mint-soft object-cover shadow-2xl" />
        </div>
      </section>

      <section id="how" className="page py-16">
        <h2 className="text-center text-3xl font-bold">How It Works</h2>
        <div className="relative mx-auto mt-10 grid max-w-3xl grid-cols-3 text-center">
          <div className="absolute left-[16%] right-[16%] top-7 h-0.5 bg-mint" />
          {steps.map(([Icon, title], i) => (
            <button key={title} onClick={() => setActive(i)} onMouseEnter={() => setActive(i)} aria-pressed={active === i} className="relative flex flex-col items-center gap-3 px-1 text-sm font-semibold sm:text-base">
              <span className={`flex h-14 w-14 items-center justify-center rounded-full border-2 border-mint transition ${active === i ? "bg-primary text-primary-foreground" : "bg-card text-primary"}`}><Icon aria-hidden="true" /></span>
              {title}
            </button>
          ))}
        </div>
        <div className="surface mx-auto mt-8 max-w-xl p-6 text-center">
          <p className="text-lg">{text}</p>
          <Link to={to} className="mt-3 inline-block font-semibold text-primary underline">{label}</Link>
        </div>
      </section>

      {teams.length > 0 && (
        <section className="page pb-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-3xl font-bold">Projects looking for people</h2>
            <Link to="/teams" className="font-semibold text-primary underline">View all teams</Link>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {teams.slice(0, 3).map((t) => <TeamCard key={t.id} team={t} />)}
          </div>
        </section>
      )}
    </Layout>
  );
}
