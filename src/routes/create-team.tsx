import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Layout } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/create-team")({ component: CreateTeam });

const field = "w-full rounded-xl border border-input bg-card px-4 py-3";
const list = (v: FormDataEntryValue | null) => String(v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

function CreateTeam() {
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return setMessage("Please log in first.");
    const { error } = await supabase.from("teams").insert({
      name: text("name"),
      project_title: text("title"),
      description: text("description"),
      category: text("category"),
      required_skills: list(f.get("skills")),
      open_roles: list(f.get("roles")),
      members_needed: Number(f.get("members")),
      commitment_hours: Number(f.get("hours")),
      deadline: text("deadline") || null,
      leader_id: auth.user.id,
    });
    if (error) setMessage(error.message);
    else await navigate({ to: "/teams" });
  }

  return (
    <Layout>
      <div className="page max-w-2xl py-10">
        <h1 className="mb-4 text-3xl font-bold">Create a Team</h1>
        <form onSubmit={submit} className="surface space-y-3 p-6">
          <input name="name" required placeholder="Team name" className={field} />
          <input name="title" required placeholder="Project title" className={field} />
          <textarea name="description" required placeholder="Project description" className={field} />
          <input name="category" required placeholder="Category (e.g. Web, AI, Design)" className={field} />
          <input name="skills" required placeholder="Required skills, comma separated" className={field} />
          <input name="roles" required placeholder="Available roles, comma separated" className={field} />
          <label className="block text-sm">Members needed<input name="members" type="number" min={1} max={20} defaultValue={3} required className={field} /></label>
          <label className="block text-sm">Hours per week<input name="hours" type="number" min={1} max={60} defaultValue={5} required className={field} /></label>
          <label className="block text-sm">Deadline<input name="deadline" type="date" className={field} /></label>
          <button className="w-full rounded-full bg-cta py-3 font-semibold text-cta-foreground">Create team</button>
          <p role="status">{message}</p>
        </form>
      </div>
    </Layout>
  );
}
