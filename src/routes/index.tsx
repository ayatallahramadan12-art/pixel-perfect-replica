import { createFileRoute, Link } from "@tanstack/react-router";
import { Layout } from "@/components/layout";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Mosh-Lwahdak | You Don't Build Alone" }] }),
  component: Index,
});

const steps = [
  ["🔎", "Discover People", "Find teammates by skills and interests."],
  ["🤝", "Build Your Team", "Agree on roles, commitment and milestones."],
  ["🚀", "Organize & Achieve", "Plan tasks, track progress and record contributions."],
];
const features = ["Find compatible teammates", "Define clear team roles", "Organize tasks", "Track contributions"];
const cta = "rounded-full bg-cta px-7 py-3 font-semibold text-cta-foreground shadow-lg transition hover:-translate-y-1";

function Index() {
  return (
    <Layout>
      <section className="overflow-hidden bg-gradient-to-br from-mint-soft to-background">
        <div className="page grid items-center gap-10 py-16 md:grid-cols-2">
          <div className="animate-rise">
            <span className="rounded-full bg-primary px-4 py-1 text-sm font-semibold text-primary-foreground">Find your people</span>
            <h1 className="mt-5 text-5xl font-extrabold leading-tight sm:text-7xl">You Don't Build <span className="bg-cta px-2">Alone.</span></h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">Find the right people, build your dream team, and turn your ideas into real projects.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/teams" className={cta}>Find Your Team</Link>
              <Link to="/create-team" className="rounded-full border-2 border-primary px-7 py-3 font-semibold text-primary">Create a Team</Link>
            </div>
          </div>
          <img src="/hero.svg" alt="A team working together" className="w-full animate-rise" />
        </div>
      </section>
      <section id="how" className="page py-20">
        <h2 className="text-center text-4xl font-bold">How It Works</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map(([icon, title, text], i) => (
            <article key={title} className="surface surface-hover p-8">
              <span className="text-5xl" aria-hidden="true">{icon}</span>
              <p className="eyebrow mt-5 text-muted-foreground">Step {i + 1}</p>
              <h3 className="mt-1 text-2xl font-bold">{title}</h3>
              <p className="mt-2 text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="bg-primary-deep py-20 text-primary-foreground">
        <div className="page">
          <h2 className="text-4xl font-bold text-primary-foreground">Why Mosh-Lwahdak?</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => <p key={f} className="rounded-2xl border border-mint p-6 text-lg font-semibold">{f}</p>)}
          </div>
        </div>
      </section>
      <section className="page py-20 text-center">
        <h2 className="text-3xl font-bold">Your next project starts with the right people.</h2>
        <p className="mt-8"><Link to="/auth" className={cta}>Get Started</Link></p>
      </section>
    </Layout>
  );
}
