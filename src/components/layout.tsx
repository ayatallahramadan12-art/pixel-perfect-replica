import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

const links = [["/", "Home"], ["/teams", "Explore Teams"], ["/people", "Find Teammates"], ["/workspace", "Workspace"], ["/profile", "My Profile"]] as const;

const banners: Record<string, [string, string]> = {
  "/people": ["Find Teammates", "Meet people whose skills complete yours."],
  "/profile": ["My Profile", "Show people what you bring to a team."],
  "/create-team": ["Create a Team", "Turn your idea into a project with the right people."],
  "/workspace": ["Team Workspace", "Agree, plan and keep moving together."],
};

export function Layout({ children }: { children: ReactNode }) {
  const banner = banners[useLocation().pathname];
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b bg-white">
        <nav className="page flex flex-wrap items-center justify-between gap-3 py-3">
          <Link to="/"><img src="/logo.svg" alt="Mosh-Lwahdak" className="h-14 w-auto" /></Link>
          <div className="flex flex-wrap items-center gap-1 text-sm font-semibold text-primary">
            {links.map(([to, label]) => <Link key={to} to={to} className="rounded-xl px-3 py-2" activeProps={{ className: "bg-mint-soft" }}>{label}</Link>)}
            <a href="/#how" className="px-3 py-2">How It Works</a>
          </div>
          <div className="flex items-center gap-4 text-sm font-semibold">
            {signedIn ? <button onClick={() => void supabase.auth.signOut().then(() => window.location.assign("/"))}>Log out</button> : <Link to="/auth">Log in</Link>}
            <Link to="/create-team" className="rounded-xl bg-cta px-5 py-3 text-cta-foreground">Start Building →</Link>
          </div>
        </nav>
      </header>
      {banner && (
        <section className="bg-primary-deep py-14 text-primary-foreground">
          <div className="page animate-rise">
            <p className="text-5xl font-extrabold">{banner[0]}</p>
            <p className="mt-3 text-lg opacity-90">{banner[1]}</p>
          </div>
        </section>
      )}
      <main className={`flex-1 ${banner ? "[&_h1]:sr-only" : ""}`}>{children}</main>
      <footer className="bg-primary-deep py-12 text-primary-foreground">
        <div className="page flex flex-wrap justify-between gap-8">
          <div>
            <p className="text-2xl font-bold">Mosh-Lwahdak</p>
            <p className="mt-2 max-w-sm opacity-80">From the first idea, to the first team, to the first achievement: you’re not alone.</p>
          </div>
          <nav className="flex flex-col gap-2 text-sm">
            {links.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
          </nav>
        </div>
      </footer>
    </div>
  );
}

export const Tags = ({ items }: { items: string[] | null }) => (
  <div className="mt-3 flex flex-wrap gap-2">
    {(items ?? []).map((t) => <span key={t} className="rounded-full bg-mint-soft px-3 py-1 text-xs font-semibold text-primary">{t}</span>)}
  </div>
);
