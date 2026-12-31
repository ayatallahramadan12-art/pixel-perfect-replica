import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b bg-card">
        <nav className="page flex flex-wrap items-center justify-between gap-3 py-3">
          <Link to="/"><img src="/logo.png" alt="Mosh-Lwahdak مش لوحدك" className="h-16 w-auto" /></Link>
          <div className="flex flex-wrap items-center gap-5 text-sm font-semibold text-primary">
            <Link to="/teams">Explore Teams</Link>
            <Link to="/people">Find Teammates</Link>
            <Link to="/create-team">Create a Team</Link>
            <Link to="/workspace">Workspace</Link>
            <Link to="/profile">My Profile</Link>
            <Link to="/auth" className="rounded-full bg-cta px-5 py-2 text-cta-foreground">Login / Sign Up</Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-primary-deep py-8 text-center text-primary-foreground">
        <p dir="rtl" className="font-arabic">من أول فكرة، لأول تيم، لأول إنجاز... مش لوحدك.</p>
      </footer>
    </div>
  );
}

export const Tags = ({ items }: { items: string[] | null }) => (
  <div className="mt-3 flex flex-wrap gap-2">
    {(items ?? []).map((t) => <span key={t} className="rounded-full bg-mint-soft px-3 py-1 text-xs font-semibold text-primary">{t}</span>)}
  </div>
);
