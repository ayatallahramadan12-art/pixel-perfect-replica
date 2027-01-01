import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

const links = [["/teams", "Teams"], ["/people", "People"], ["/workspace", "Workspace"], ["/profile", "Profile"]] as const;

const banners: Record<string, [string, string]> = {
  "/people": ["Find Teammates", "Meet people whose skills complete yours."],
  "/profile": ["My Profile", "Show people what you bring to a team."],
  "/create-team": ["Create a Project", "Turn your idea into a project with the right people."],
  "/workspace": ["Team Workspace", "Agree, plan and keep moving together."],
};

const fonts = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&display=swap";
// type, corner and shadow rules applied to every page
const style = "[&_.font-display]:[font-family:'Bricolage_Grotesque',sans-serif] [&_.surface]:rounded-md [&_.surface]:shadow-none max-sm:[&_input]:text-base max-sm:[&_select]:text-base";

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
    <div className={`flex min-h-screen flex-col overflow-x-clip bg-[#F7F8F4] text-[#14231F] ${style}`}>
      <link rel="stylesheet" href={fonts} />
      <header className="border-b border-[#14231F]/20">
        <nav className="page flex flex-wrap items-center justify-between gap-3 py-4">
          <Link to="/"><img src="/logo.svg" alt="Mosh-Lwahdak" className="h-11 w-auto" /></Link>
          <button onClick={() => setOpen(!open)} aria-expanded={open} className="font-semibold underline md:hidden">{open ? "Close" : "Menu"}</button>
          <div className={`${open ? "flex" : "hidden"} w-full flex-col gap-4 py-3 font-semibold md:flex md:w-auto md:flex-row md:items-center md:gap-8 md:py-0`}>
            {links.map(([to, label]) => <Link key={to} to={to} activeProps={{ className: "underline decoration-[#5CC8A1] decoration-4 underline-offset-8" }}>{label}</Link>)}
            {signedIn ? <button onClick={() => void supabase.auth.signOut().then(() => window.location.assign("/"))} className="text-left">Log out</button> : <Link to="/auth">Log in</Link>}
            <Link to="/create-team" className="bg-[#C7F464] px-5 py-3 text-center">Create a Project</Link>
          </div>
        </nav>
      </header>
      {banner && (
        <section className="page border-b border-[#14231F]/20 py-10 md:py-16">
          <p className="font-display text-5xl font-extrabold leading-none tracking-tight md:text-8xl">{banner[0]}</p>
          <p className="mt-4 text-lg md:ml-[40%]">{banner[1]}</p>
        </section>
      )}
      <main className={`min-w-0 flex-1 ${banner ? "[&_h1]:sr-only" : ""}`}>{children}</main>
      <footer className="bg-[#14231F] py-16 text-[#F7F8F4]">
        <div className="page">
          <p className="font-display text-[11vw] font-extrabold leading-none text-[#C7F464] md:text-8xl">Mosh-Lwahdak</p>
          <div className="mt-8 flex flex-col gap-6 md:flex-row md:justify-between">
            <p className="max-w-sm text-[#F7F8F4]/80">From the first idea, to the first team, to the first achievement: you’re not alone.</p>
            <nav className="flex flex-wrap gap-6 font-semibold">
              {links.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}

export const Tags = ({ items }: { items: string[] | null }) => (
  <div className="mt-3 flex flex-wrap gap-2">
    {(items ?? []).map((t) => <span key={t} className="border border-[#0F4C45]/30 px-2 py-1 text-xs font-semibold text-[#0F4C45]">{t}</span>)}
  </div>
);
