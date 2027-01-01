import { createFileRoute, Link } from "@tanstack/react-router";
import { Layout } from "@/components/layout";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Mosh-Lwahdak | You Don't Build Alone" }] }),
  component: Index,
});

// Photo by Vitaly Gariev on Unsplash (Unsplash License)
const photo = "https://images.unsplash.com/photo-1758270705317-3ef6142d306f?fm=jpg&q=70&w=1200&auto=format&fit=crop";

const steps = [
  ["Discover People", "Find teammates by skills and interests."],
  ["Build Your Team", "Agree on roles, commitment and milestones."],
  ["Organize & Achieve", "Plan tasks, track progress and record contributions."],
];

function Index() {
  return (
    <Layout>
      <section className="bg-primary-deep text-primary-foreground">
        <div className="page grid items-center gap-12 py-16 md:grid-cols-2">
          <div className="animate-rise">
            <span className="eyebrow rounded-full border border-mint px-4 py-2 text-mint">● Built for builders, together</span>
            <h1 className="mt-7 text-5xl font-extrabold leading-tight text-primary-foreground sm:text-7xl">You Don’t Build <span className="block text-[#C7F464]">Alone.</span></h1>
            <p className="mt-6 max-w-lg text-xl opacity-90">Find the right people, build your dream team, and turn your ideas into real projects.</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/teams" className="rounded-xl bg-cta px-6 py-4 font-semibold text-cta-foreground">Find Your Team →</Link>
              <Link to="/create-team" className="rounded-xl border border-mint px-6 py-4 font-semibold">Create a Team ↗</Link>
            </div>
            <p className="mt-8 font-semibold">For students, makers, and ambitious ideas.</p>
          </div>
          <div className="relative animate-rise">
            <img src={photo} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/hero.svg"; }} alt="Students working together around a laptop" className="aspect-[7/5] w-full rounded-3xl border border-mint bg-mint-soft object-cover shadow-2xl" />
            <span className="absolute -right-2 top-5 rounded-xl bg-cta px-5 py-3 font-semibold text-cta-foreground">✦ Better together</span>
            <div className="absolute -bottom-5 -left-4 rounded-xl bg-white p-4 text-primary shadow-xl">
              <p className="font-bold">The team is coming together</p>
              <p className="text-sm">Good ideas grow with good people.</p>
            </div>
          </div>
        </div>
      </section>
      <section id="how" className="page py-20">
        <h2 className="text-center text-4xl font-bold">How It Works</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map(([title, text], i) => (
            <article key={title} className="surface surface-hover p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-mint-soft text-xl font-bold text-primary">{i + 1}</span>
              <h3 className="mt-5 text-2xl font-bold">{title}</h3>
              <p className="mt-2 text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>
      </section>
    </Layout>
  );
}
