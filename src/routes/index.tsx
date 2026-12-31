import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mosh-Lwahdak | You Don't Build Alone" },
      { name: "description", content: "Find your people, build your team, and keep moving." },
    ],
  }),
  component: Index,
});

const steps = [
  ["Discover People", "Find teammates by skills and interests."],
  ["Build Your Team", "Agree on roles, commitment and milestones."],
  ["Organize & Achieve", "Plan tasks, track progress and record contributions."],
];

const cta = "inline-block rounded-full bg-cta px-6 py-3 font-semibold text-cta-foreground transition hover:-translate-y-0.5";

function Index() {
  return (
    <div>
      <header className="bg-primary-deep text-primary-foreground">
        <nav className="page flex items-center justify-between py-4">
          <a href="#top" className="font-bold">Mosh-Lwahdak <span dir="rtl" className="font-arabic text-mint">مش لوحدك</span></a>
          <div className="flex gap-4 text-sm"><a href="#how">How It Works</a><a href="/auth">Login / Sign Up</a></div>
        </nav>
      </header>
      <main id="top">
        <section className="page py-20 text-center">
          <h1 className="text-4xl font-bold sm:text-6xl">You Don't Build Alone.</h1>
          <p className="mx-auto mt-5 max-w-xl text-muted-foreground">
            Find the right people, build your dream team, and turn your ideas into real projects.
          </p>
          <a href="#how" className={`${cta} mt-8`}>See How It Works</a>
        </section>
        <section id="how" className="page grid gap-5 pb-20 md:grid-cols-3">
          {steps.map(([title, text], i) => (
            <article key={title} className="surface surface-hover p-6">
              <span className="eyebrow text-muted-foreground">Step {i + 1}</span>
              <h2 className="mt-2 text-xl font-bold">{title}</h2>
              <p className="mt-2 text-muted-foreground">{text}</p>
            </article>
          ))}
        </section>
      </main>
      <footer className="bg-primary-deep py-8 text-center text-primary-foreground">
        <p dir="rtl" className="font-arabic">من أول فكرة، لأول تيم، لأول إنجاز... مش لوحدك.</p>
      </footer>
    </div>
  );
}
