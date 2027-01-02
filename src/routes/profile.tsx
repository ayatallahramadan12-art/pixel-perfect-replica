import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Layout } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

const field = "mt-1 w-full rounded-xl border border-input bg-card px-4 py-3 font-normal";
const list = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);
const db = supabase as any;

function ProfilePage() {
  const [profile, setProfile] = useState<any>();
  const [message, setMessage] = useState("Loading...");

  async function load() {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return setMessage("Please log in first.");
    const { data, error } = await supabase.from("profiles").select("*").eq("id", auth.user.id).single();
    setProfile(data);
    setMessage(error ? error.message : "");
  }
  useEffect(() => { void load(); }, []);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const { error } = await db.from("profiles").update({
      ...v,
      full_name: v.full_name.trim(),
      skills: list(v.skills),
      interests: list(v.interests),
      previous_projects: list(v.previous_projects),
      github_url: v.github_url || null,
      linkedin_url: v.linkedin_url || null,
    }).eq("id", profile.id);
    if (error) return setMessage(error.message);
    await load();
    setMessage("Profile saved.");
  }

  const done = profile ? [profile.full_name, profile.bio, profile.skills?.length, profile.interests?.length, profile.previous_projects?.length, profile.github_url || profile.linkedin_url].filter(Boolean).length : 0;
  const extra = profile && "headline" in profile;
  const input = (name: string, label: string, value: string, type = "text") => (
    <label className="block text-sm font-semibold">{label}
      <input name={name} type={type} defaultValue={value ?? ""} required={name === "full_name"} className={field} />
    </label>
  );
  const area = (name: string, label: string, value: string) => (
    <label className="block text-sm font-semibold">{label}
      <textarea name={name} dir="auto" defaultValue={value} maxLength={600} className={field} />
    </label>
  );

  return (
    <Layout>
      <div className="page max-w-2xl py-10">
        <h1>My Profile</h1>
        <p role="status" className="mb-3">{message}</p>
        {!profile && <Link to="/auth" className="underline">Login / Sign Up</Link>}
        {profile && (
          <>
            <div className="surface mb-5 p-5">
              <div className="flex flex-wrap justify-between gap-3 font-semibold">
                <p>Profile {Math.round((done / 6) * 100)}% complete</p>
                <Link to="/person/$id" params={{ id: profile.id }} className="underline">View my public profile</Link>
              </div>
              <div className="mt-3 h-3 rounded-full bg-muted"><div className="h-3 rounded-full bg-mint" style={{ width: `${(done / 6) * 100}%` }} /></div>
            </div>
            <form onSubmit={save} className="surface space-y-4 p-6">
              {input("full_name", "Full name", profile.full_name)}
              {extra && input("headline", "Headline", profile.headline)}
              {extra && (
                <label className="block text-sm font-semibold">Availability
                  <select name="availability" defaultValue={profile.availability} className={field}>
                    <option value="">Not set</option>
                    <option>Open to join a team</option>
                    <option>Busy right now</option>
                  </select>
                </label>
              )}
              {area("bio", "About", profile.bio)}
              {input("skills", "Skills, comma separated", profile.skills?.join(", "))}
              {input("interests", "Interests, comma separated", profile.interests?.join(", "))}
              {extra && area("experience", "Experience", profile.experience)}
              {extra && area("education", "Education", profile.education)}
              {input("previous_projects", "Previous projects, comma separated", profile.previous_projects?.join(", "))}
              {input("github_url", "GitHub link", profile.github_url, "url")}
              {input("linkedin_url", "LinkedIn link", profile.linkedin_url, "url")}
              <button className="w-full rounded-xl bg-cta py-3 font-semibold text-cta-foreground">Save profile</button>
            </form>
          </>
        )}
      </div>
    </Layout>
  );
}
