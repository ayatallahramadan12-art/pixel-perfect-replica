import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Layout } from "@/components/layout";
import { TeamCircle } from "@/components/team-circle";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/create-team")({ component: CreateTeam });

const field = "w-full rounded-xl border border-input bg-card px-4 py-3";
const suggested = ["Frontend Developer", "UI/UX Designer", "Backend Developer", "Marketing"];
const list = (v: FormDataEntryValue | null) => String(v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

function CreateTeam() {
  const [name, setName] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const toggle = (role: string) => setRoles((r) => (r.includes(role) ? r.filter((x) => x !== role) : r.length < 8 ? [...r, role] : r));
  const addCustom = () => {
    const role = custom.trim();
    if (role && !roles.includes(role)) toggle(role);
    setCustom("");
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (roles.length === 0) return setMessage("Add at least one role to your circle.");
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return setMessage("Please log in first.");
    const { data, error } = await supabase.from("teams").insert({
      name: name.trim(),
      project_title: text("title"),
      description: text("description"),
      category: text("category"),
      required_skills: list(f.get("skills")),
      open_roles: roles,
      members_needed: roles.length,
      commitment_hours: Number(f.get("hours")),
      deadline: text("deadline") || null,
      leader_id: auth.user.id,
    }).select("id").single();
    if (error) setMessage(error.message);
    else await navigate({ to: "/team/$id", params: { id: data.id } });
  }

  return (
    <Layout>
      <div className="page py-10">
        <h1>Build Your Circle</h1>
        <div className="grid items-start gap-10 lg:grid-cols-2">
          <section className="lg:sticky lg:top-24">
            <h2 className="text-3xl font-extrabold">Build Your Circle</h2>
            <p className="mt-2 text-muted-foreground">Pick the pieces your team is missing.</p>
            <TeamCircle project={name} members={[{ name: "You", label: "Team leader" }]} missing={roles} />
            <div className="flex flex-wrap justify-center gap-2">
              {[...new Set([...suggested, ...roles])].map((role) => (
                <button key={role} type="button" aria-pressed={roles.includes(role)} onClick={() => toggle(role)} className={`rounded-full border border-primary px-4 py-2 text-sm font-semibold ${roles.includes(role) ? "bg-primary text-primary-foreground" : "text-primary"}`}>{role}</button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }} maxLength={24} placeholder="Another role" aria-label="Another role" className={field} />
              <button type="button" onClick={addCustom} className="rounded-xl border border-primary px-5 font-semibold text-primary">Add</button>
            </div>
          </section>
          <form onSubmit={submit} className="surface space-y-3 p-6">
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} placeholder="Team name" aria-label="Team name" className={field} />
            <input name="title" required placeholder="Project title" className={field} />
            <textarea name="description" required placeholder="What are you building?" className={field} />
            <input name="category" required placeholder="Category (Web, AI, Design)" className={field} />
            <input name="skills" required placeholder="Required skills, comma separated" className={field} />
            <label className="block text-sm">Hours per week<input name="hours" type="number" min={1} max={60} defaultValue={5} required className={field} /></label>
            <label className="block text-sm">Deadline<input name="deadline" type="date" className={field} /></label>
            <button className="w-full rounded-xl bg-cta py-3 font-semibold text-cta-foreground">Create team</button>
            <p role="status">{message}</p>
          </form>
        </div>
      </div>
    </Layout>
  );
}
