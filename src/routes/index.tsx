import { createFileRoute, Link } from "@tanstack/react-router";
import { Layout } from "@/components/layout";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Mosh-Lwahdak | You Don't Build Alone" }] }),
  component: Index,
});

const steps = [
  ["Discover People", "Find teammates by skills and interests."],
  ["Build Your Team", "Agree on roles, commitment and milestones."],
  ["Organize & Achieve", "Plan tasks, track progress and record contributions."],
];

function Index() {
  return (
    <Layout>
      <section className="bg-primary-deep py-24 text-center text-primary-foreground">
        <div className="page animate-rise">
          <h1 className="text-4xl font-bold text-primary-foreground sm:text-6xl">You Don't Build Alone.</h1>
          <p className="mx-auto mt-5 max-w-xl opacity-80">Find the right people, build your dream team, and turn your ideas into real projects.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/teams" className="rounded-full bg-cta px-6 py-3 font-semibold text-cta-foreground">Find Your Team</Link>
            <Link to="/people" className="rounded-full border border-mint px-6 py-3 font-semibold">Find Teammates</Link>
          </div>
        </div>
      </section>
      <section className="page grid gap-5 py-16 md:grid-cols-3">
        {steps.map(([title, text], i) => (
          <article key={title} className="surface surface-hover p-6">
            <span className="eyebrow text-muted-foreground">Step {i + 1}</span>
            <h2 className="mt-2 text-xl font-bold">{title}</h2>
            <p className="mt-2 text-muted-foreground">{text}</p>
          </article>
        ))}
      </section>
    </Layout>
  );
}
