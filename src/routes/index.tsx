import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarClock, KanbanSquare, MessagesSquare, Rocket, Search, UsersRound, Vote } from "lucide-react";
import { Layout } from "@/components/layout";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Mosh-Lwahdak | You Don't Build Alone" }] }),
  component: Index,
});

// Photos by Vitaly Gariev on Unsplash (Unsplash License)
const img = (id: string) => `https://images.unsplash.com/photo-${id}?fm=jpg&q=75&w=1200&auto=format&fit=crop`;
const cta = "inline-block rounded-xl bg-cta px-6 py-4 font-semibold text-cta-foreground transition hover:-translate-y-0.5";

const steps = [
  { icon: Search, title: "Discover People", text: "Search by skill and interest to find people who complete you." },
  { icon: UsersRound, title: "Build Your Team", text: "Create a project, choose the roles you need and accept requests." },
  { icon: Rocket, title: "Organize and Achieve", text: "Assign tasks, set deadlines and watch your progress grow." },
];
const tools = [
  { icon: KanbanSquare, title: "Task board", text: "Priorities, deadlines and review before a task is done." },
  { icon: MessagesSquare, title: "Team chat", text: "Reply, pin and turn a message into a task." },
  { icon: Vote, title: "Decisions", text: "Vote together and keep a record of what you chose." },
  { icon: CalendarClock, title: "Availability", text: "See when everyone is free and plan meetings." },
];

function Index() {
  return (
    <Layout>
      <section className="bg-primary-deep text-primary-foreground">
        <div className="page grid items-center gap-14 py-20 md:grid-cols-2">
          <div className="animate-rise">
            <h1 className="text-5xl font-extrabold leading-[1.05] text-primary-foreground sm:text-7xl">You Don’t Build <span className="block text-[#C7F464]">Alone.</span></h1>
            <p className="mt-6 max-w-lg text-xl leading-relaxed opacity-90">Find the right people, build your dream team, and turn your ideas into real projects.</p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link to="/teams" className={cta}>Explore Teams</Link>
              <Link to="/create-team" className="rounded-xl border border-mint px-6 py-4 font-semibold">Create a Project</Link>
            </div>
          </div>
          <div className="relative animate-rise">
            <img src={img("1758270705317-3ef6142d306f")} alt="Students working together around a laptop" className="aspect-[7/5] w-full rounded-3xl bg-mint-soft object-cover shadow-2xl" />
            <p className="absolute -right-2 top-6 rounded-xl bg-cta px-5 py-3 font-semibold text-cta-foreground shadow-lg">Better together</p>
            <div className="absolute -bottom-6 -left-3 rounded-2xl bg-white p-5 text-primary shadow-xl">
              <p className="font-bold">The team is coming together</p>
              <p className="text-sm">Good ideas grow with good people.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="page py-24">
        <h2 className="text-center text-4xl font-extrabold">From idea to done, in three steps</h2>
        <ol className="relative mt-14 grid gap-10 md:grid-cols-3">
          <li aria-hidden="true" className="absolute left-[16%] right-[16%] top-8 hidden h-0.5 bg-mint md:block" />
          {steps.map(({ icon: Icon, title, text }) => (
            <li key={title} className="group relative text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-mint bg-card text-primary transition group-hover:bg-primary group-hover:text-primary-foreground"><Icon aria-hidden="true" /></span>
              <h3 className="mt-5 text-2xl font-bold">{title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-mint-soft py-24">
        <div className="page grid items-center gap-14 md:grid-cols-2">
          <img src={img("1758270705518-b61b40527e76")} alt="A group of students collaborating" loading="lazy" className="aspect-[4/5] w-full rounded-3xl object-cover shadow-xl" />
          <div>
            <h2 className="text-4xl font-extrabold">One place to keep your team moving</h2>
            <p className="mt-4 text-lg text-muted-foreground">Finding people is the start. Your workspace helps you finish.</p>
            <ul className="mt-8 divide-y divide-primary/15">
              {tools.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex gap-4 py-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                  <div>
                    <h3 className="text-lg font-bold">{title}</h3>
                    <p className="text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="page py-24">
        <div className="rounded-3xl bg-primary px-6 py-16 text-center text-primary-foreground">
          <h2 className="text-4xl font-extrabold text-primary-foreground">Your next project starts with the right people.</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/auth" className={cta}>Get Started</Link>
            <Link to="/people" className="rounded-xl border border-mint px-6 py-4 font-semibold">Find Teammates</Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}
