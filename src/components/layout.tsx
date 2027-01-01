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

// small-screen fixes applied to every page: smaller headings, no sideways scroll
const mobile = "max-sm:[&_h1]:text-4xl max-sm:[&_h2]:text-2xl max-sm:[&_input]:text-base max-sm:[&_select]:text-base";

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
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[url(/pattern.svg)]">
      <header className={`sticky top-3 z-10 px-3 ${path === "/" ? "-mb-24" : "mb-3 mt-3"}`}>
        <nav className={`mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 border bg-white/90 px-5 py-2 shadow-xl backdrop-blur ${open ? "rounded-3xl" : "rounded-3xl lg:rounded-full"}`}>
          <Link to="/"><img src="/logo.svg" alt="Mosh-Lwahdak" className="h-11 w-auto" /></Link>
          <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu" className="rounded-full border px-4 py-2 text-xl text-primary lg:hidden">{open ? "✕" : "☰"}</button>
          <div className={`${open ? "flex" : "hidden"} w-full flex-col gap-1 pb-3 text-sm font-semibold text-primary lg:flex lg:w-auto lg:flex-row lg:items-center lg:pb-0`}>
            {links.map(([to, label]) => <Link key={to} to={to} className="rounded-full px-3 py-2" activeProps={{ className: "bg-mint-soft" }}>{label}</Link>)}
            {signedIn ? <button onClick={() => void supabase.auth.signOut().then(() => window.location.assign("/"))} className="px-3 py-2 text-left">Log out</button> : <Link to="/auth" className="px-3 py-2">Log in</Link>}
            <Link to="/create-team" className="rounded-full bg-cta px-5 py-2 text-center text-cta-foreground">Start Building</Link>
          </div>
        </nav>
      </header>
      {banner && (
        <section className="mx-3 rounded-[2rem] bg-[#0A2E29] bg-[url(/network.svg)] bg-cover bg-center py-10 text-white sm:py-16">
          <div className="page animate-rise">
            <p className="text-3xl font-extrabold sm:text-6xl">{banner[0]}</p>
            <p className="mt-2 text-white/80 sm:text-lg">{banner[1]}</p>
          </div>
        </section>
      )}
      <main className={`min-w-0 flex-1 ${mobile} ${banner ? "[&_h1]:sr-only" : ""}`}>{children}</main>
      <footer className="m-3 rounded-[2rem] bg-[#0A2E29] py-10 text-white">
        <div className="page flex flex-col gap-6 sm:flex-row sm:justify-between">
          <div>
            <p className="text-2xl font-bold">Mosh-Lwahdak</p>
            <p className="mt-2 max-w-sm text-white/80">From the first idea, to the first team, to the first achievement: you’re not alone.</p>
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
