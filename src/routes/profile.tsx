import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Layout } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/profile")({ component: ProfilePage });

const field = "w-full rounded-xl border border-input bg-card px-4 py-3";
const list = (v: FormDataEntryValue | null) => String(v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

function ProfilePage() {
  const [profile, setProfile] = useState<any>();
  const [message, setMessage] = useState("Loading...");

  useEffect(() => {
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return setMessage("Please log in first.");
      const { data, error } = await supabase.from("profiles").select("*").eq("id", auth.user.id).single();
      setProfile(data);
      setMessage(error ? error.message : "");
    })();
  }, []);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.from("profiles").update({
      full_name: String(f.get("full_name")).trim(),
      bio: String(f.get("bio")),
      skills: list(f.get("skills")),
      interests: list(f.get("interests")),
      previous_projects: list(f.get("projects")),
      github_url: String(f.get("github")) || null,
      linkedin_url: String(f.get("linkedin")) || null,
    }).eq("id", profile.id);
    setMessage(error ? error.message : "Profile saved.");
  }

  return (
    <Layout>
      <div className="page max-w-2xl py-10">
        <h1 className="mb-4 text-3xl font-bold">My Profile</h1>
        <p role="status" className="mb-3">{message}</p>
        {!profile && <Link to="/auth" className="underline">Login / Sign Up</Link>}
        {profile && (
          <form onSubmit={save} className="surface space-y-3 p-6">
            <input name="full_name" required maxLength={80} defaultValue={profile.full_name} placeholder="Full name" className={field} />
            <textarea name="bio" maxLength={400} defaultValue={profile.bio} placeholder="Short bio" className={field} />
            <input name="skills" defaultValue={profile.skills?.join(", ")} placeholder="Skills, comma separated" className={field} />
            <input name="interests" defaultValue={profile.interests?.join(", ")} placeholder="Interests, comma separated" className={field} />
            <input name="projects" defaultValue={profile.previous_projects?.join(", ")} placeholder="Previous projects, comma separated" className={field} />
            <input name="github" type="url" defaultValue={profile.github_url ?? ""} placeholder="GitHub link" className={field} />
            <input name="linkedin" type="url" defaultValue={profile.linkedin_url ?? ""} placeholder="LinkedIn link" className={field} />
            <button className="w-full rounded-full bg-cta py-3 font-semibold text-cta-foreground">Save profile</button>
            <button type="button" onClick={async () => { await supabase.auth.signOut(); window.location.assign("/"); }} className="w-full text-sm underline">Log out</button>
          </form>
        )}
      </div>
    </Layout>
  );
}
