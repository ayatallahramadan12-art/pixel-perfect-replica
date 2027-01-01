import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarClock, ClipboardList, KanbanSquare, LineChart, MessagesSquare, Rocket, Search, UsersRound, Vote } from "lucide-react";
import { Layout } from "@/components/layout";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Mosh-Lwahdak | You Don't Build Alone" }] }),
  component: Index,
});

// Photos by Vitaly Gariev on Unsplash (Unsplash License)
const img = (id: string) => `https://images.unsplash.com/photo-${id}?fm=jpg&q=70&w=1200&auto=format&fit=crop`;
const hero = img("1758270705317-3ef6142d306f");
const group = img("1758270705518-b61b40527e76");
const cta = "inline-block rounded-xl bg-cta px-6 py-4 font-semibold text-cta-foreground transition hover:-translate-y-1";
const photoClass = "aspect-[7/5] w-full rounded-3xl bg-mint-soft object-cover shadow-xl";
const iconBox = "flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground";

const steps = [
  [Search, "Discover People", "Find teammates by skills and interests."],
  [UsersRound, "Build Your Team", "Agree on roles, commitment and milestones."],
  [Rocket, "Organize and Achieve", "Plan tasks, track progress and record contributions."],
] as const;
const features = [
  [KanbanSquare, "Task board", "Priorities, deadlines and review before done."],
  [MessagesSquare, "Team chat", "Reply, pin and turn messages into tasks."],
  [Vote, "Decisions", "Vote together and keep a record."],
  [CalendarClock, "Availability", "Find a meeting time that works."],
  [ClipboardList, "Team rules", "Agree on how you will work."],
  [LineChart, "Contributions", "See what each person has completed."],
] as const;
const questions = [
  ["Who is it for?", "Students, fresh graduates, freelancers and anyone with a project idea."],
  ["Do I need a project idea?", "No. You can join a team that is looking for your skills."],
  ["Who can see my team workspace?", "Tasks and chat are for team members only."],
];

function Index() {
  return (
    <Layout>
      <section className="bg-primary-deep text-primary-foreground">
        <div className="page grid items-center gap-12 py-16 md:grid-cols-2">
          <div className="animate-rise">
            <span className="eyebrow text-mint">Built for builders, together</span>
            <h1 className="mt-5 text-5xl font-extrabold leading-tight text-primary-foreground sm:text-7xl">You Don’t Build <span className="block text-[#C7F464]">Alone.</span></h1>
            <p className="mt-6 max-w-lg text-xl opacity-90">Find the right people, build your dream team, and turn your ideas into real projects.</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/teams" className={cta}>Find Your Team</Link>
              <Link to="/create-team" className="rounded-xl border border-mint px-6 py-4 font-semibold">Create a Team</Link>
            </div>
          </div>
          <img src={hero} alt="Students working together around a laptop" className={`${photoClass} animate-rise`} />
        </div>
      </section>

      <section className="page grid items-center gap-12 py-20 md:grid-cols-2">
        <img src={group} alt="A group of students collaborating" loading="lazy" className={photoClass} />
        <div>
          <h2 className="text-4xl font-bold">Great ideas stall without the right team.</h2>
          <p className="mt-4 text-lg text-muted-foreground">It is hard to find people with the skills you need, and even harder to stay organized once you start.</p>
          <p className="mt-4 text-lg text-muted-foreground">Mosh-Lwahdak helps you find your people, agree on who does what, and keep the work moving.</p>
          <Link to="/people" className={`${cta} mt-6`}>Find Teammates</Link>
        </div>
      </section>

      <section id="how" className="bg-mint-soft py-20">
        <div className="page">
          <h2 className="text-center text-4xl font-bold">How It Works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map(([Icon, title, text], i) => (
              <article key={title} className="surface surface-hover p-8">
                <span className={iconBox}><Icon aria-hidden="true" /></span>
                <p className="eyebrow mt-5 text-muted-foreground">Step {i + 1}</p>
                <h3 className="mt-1 text-2xl font-bold">{title}</h3>
                <p className="mt-2 text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page py-20">
        <h2 className="text-4xl font-bold">Everything your team needs</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([Icon, title, text]) => (
            <article key={title} className="surface surface-hover p-6">
              <span className={iconBox}><Icon aria-hidden="true" /></span>
              <h3 className="mt-4 text-xl font-bold">{title}</h3>
              <p className="mt-1 text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="page max-w-3xl pb-20">
        <h2 className="text-center text-4xl font-bold">Questions</h2>
        {questions.map(([q, a]) => (
          <details key={q} className="surface mt-4 p-5">
            <summary className="cursor-pointer text-lg font-semibold">{q}</summary>
            <p className="mt-2 text-muted-foreground">{a}</p>
          </details>
        ))}
      </section>

      <section className="bg-primary py-20 text-center text-primary-foreground">
        <h2 className="page text-4xl font-bold text-primary-foreground">Your next project starts with the right people.</h2>
        <Link to="/auth" className={`${cta} mt-8`}>Get Started</Link>
      </section>
    </Layout>
  );
}
