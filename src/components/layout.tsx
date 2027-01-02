import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

const links = [["/", "Home"], ["/teams", "Explore Teams"], ["/people", "Find Teammates"], ["/for-you", "For You"], ["/dashboard", "Dashboard"], ["/workspace", "Workspace"], ["/profile", "My Profile"]] as const;

const banners: Record<string, [string, string]> = {
  "/people": ["Find Teammates", "Meet people whose skills complete yours."],
  "/profile": ["My Profile", "Show people what you bring to a team."],
  "/create-team": ["Create a Project", "Turn your idea into a project with the right people."],
  "/workspace": ["Team Workspace", "Agree, plan and keep moving together."],
};

// small-screen fixes applied to every page
const mobile = "max-sm:[&_input]:text-base max-sm:[&_select]:text-base";

export function Layout({ children }: { children: ReactNode }) {
  const path = useLocation().pathname;
  const banner = banners[path];
  const [signedIn, setSignedIn] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => setOpen(false), [path]);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <header className="sticky top-0 z-10 border-b bg-white print:hidden">
        <nav className="page flex flex-wrap items-center justify-between gap-3 py-2">
          <Link to="/"><img src="/logo.svg" alt="Mosh-Lwahdak" className="h-11 w-auto" /></Link>
          <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu" className="rounded-xl border px-4 py-2 text-xl text-primary xl:hidden">{open ? "✕" : "☰"}</button>
          <div className={`${open ? "flex" : "hidden"} w-full flex-col gap-1 pb-3 text-sm font-semibold text-primary xl:flex xl:w-auto xl:flex-row xl:items-center xl:pb-0`}>
            {links.map(([to, label]) => <Link key={to} to={to} className="rounded-xl px-2 py-2" activeProps={{ className: "bg-mint-soft" }}>{label}</Link>)}
            {signedIn ? <button onClick={() => void supabase.auth.signOut().then(() => window.location.assign("/"))} className="px-2 py-2 text-left">Log out</button> : <Link to="/auth" className="px-2 py-2">Log in</Link>}
            <Link to="/create-team" className="rounded-xl bg-cta px-4 py-2 text-center text-cta-foreground">Create a Project</Link>
          </div>
        </nav>
      </header>
      {banner && (
        <section className="bg-primary-deep py-8 text-primary-foreground sm:py-12">
          <div className="page">
            <p className="text-3xl font-extrabold sm:text-4xl">{banner[0]}</p>
            <p className="mt-2 opacity-90">{banner[1]}</p>
          </div>
        </section>
      )}
      <main className={`min-w-0 flex-1 ${mobile} ${banner ? "[&_h1]:sr-only" : ""}`}>{children}</main>
      <footer className="bg-primary-deep py-10 text-primary-foreground print:hidden">
        <div className="page flex flex-col gap-6 sm:flex-row sm:justify-between">
          <div>
            <p className="text-2xl font-bold">Mosh-Lwahdak</p>
            <p className="mt-2 max-w-sm opacity-80">From the first idea, to the first team, to the first achievement: you’re not alone.</p>
          </div>
          <nav className="grid grid-cols-2 gap-2 text-sm sm:flex sm:flex-col">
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
