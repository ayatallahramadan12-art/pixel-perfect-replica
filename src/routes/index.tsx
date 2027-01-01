import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarClock, ClipboardList, KanbanSquare, LineChart, MessagesSquare, Vote } from "lucide-react";
import { Layout } from "@/components/layout";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Mosh-Lwahdak | You Don't Build Alone" }] }),
  component: Index,
});

// Photos by Vitaly Gariev on Unsplash (Unsplash License)
const img = (id: string) => `https://images.unsplash.com/photo-${id}?fm=jpg&q=70&w=1200&auto=format&fit=crop`;
const photo = "h-full min-h-64 w-full rounded-[2rem] object-cover";
const cta = "rounded-full bg-cta px-8 py-4 font-semibold text-cta-foreground transition hover:-translate-y-1";
const tile = "rounded-[2rem] p-8 transition hover:-translate-y-1";

const steps = [
  ["01", "Discover People", "Find teammates by skills and interests."],
  ["02", "Build Your Team", "Agree on roles, commitment and milestones."],
  ["03", "Organize and Achieve", "Plan tasks, track progress and record contributions."],
];
const features = [
  [KanbanSquare, "Task board", "Priorities, deadlines and review before done."],
  [MessagesSquare, "Team chat", "Reply, pin and turn messages into tasks."],
  [Vote, "Decisions", "Vote together and keep a record."],
  [CalendarClock, "Availability", "Find a meeting time that works."],
  [ClipboardList, "Team rules", "Agree on how you will work."],
  [LineChart, "Contributions", "See what each person has completed."],
] as const;

function Index() {
  return (
    <Layout>
      <section className="bg-[#0A2E29] bg-[url(/network.svg)] bg-cover bg-center px-4 pb-28 pt-40 text-center text-white">
        <div className="animate-rise">
          <p className="eyebrow text-mint">Find your people. Build your team. Keep moving.</p>
          <h1 className="mx-auto mt-6 max-w-4xl text-6xl font-extrabold leading-none text-white sm:text-8xl">You Don’t Build <span className="text-[#C7F464]">Alone.</span></h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-white/80">Find the right people, build your dream team, and turn your ideas into real projects.</p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link to="/teams" className={cta}>Find Your Team</Link>
            <Link to="/create-team" className="rounded-full border border-white/30 bg-white/10 px-8 py-4 font-semibold backdrop-blur">Create a Team</Link>
          </div>
        </div>
      </section>

      <section id="how" className="page grid gap-4 py-16 md:grid-cols-3">
        <img src={img("1758270705317-3ef6142d306f")} alt="Students working around a laptop" className={`${photo} md:col-span-2`} />
        <div className={`${tile} bg-cta text-cta-foreground`}>
          <p className="text-3xl font-extrabold">Great ideas stall without the right team.</p>
          <p className="mt-4">Mosh-Lwahdak helps you find your people and keep the work moving.</p>
        </div>
        {steps.map(([number, title, text], i) => (
          <article key={number} className={`${tile} ${i === 1 ? "bg-primary text-primary-foreground" : "border bg-white"}`}>
            <p className="text-6xl font-extrabold text-mint">{number}</p>
            <p className="mt-6 text-2xl font-bold">{title}</p>
            <p className="mt-2 opacity-80">{text}</p>
          </article>
        ))}
        <div className={`${tile} bg-[#0A2E29] text-white md:row-span-2`}>
          <p className="text-4xl font-extrabold">Your next project starts with the right people.</p>
          <Link to="/auth" className={`${cta} mt-8 inline-block`}>Get Started</Link>
        </div>
        <img src={img("1758270705518-b61b40527e76")} alt="A group of students collaborating" loading="lazy" className={`${photo} md:col-span-2 md:row-span-2`} />
      </section>

      <section className="page pb-20">
        <h2 className="text-4xl font-extrabold">Everything your team needs</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([Icon, title, text]) => (
            <article key={title} className={`${tile} group border bg-white hover:bg-primary hover:text-primary-foreground`}>
              <Icon aria-hidden="true" className="h-9 w-9 text-mint" />
              <p className="mt-5 text-xl font-bold">{title}</p>
              <p className="mt-1 opacity-80">{text}</p>
            </article>
          ))}
        </div>
      </section>
    </Layout>
  );
}
