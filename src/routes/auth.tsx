import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({ component: AuthPage });

const field = "w-full rounded-xl border border-input bg-card px-4 py-3";
const titles = { login: "Log in", signup: "Sign up", forgot: "Forgot password" };
const list = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);

function AuthPage() {
  const [mode, setMode] = useState<keyof typeof titles>("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const email = get("email");
    const password = String(f.get("password") ?? "");
    setBusy(true);
    setMessage("");
    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setMessage(error ? error.message : "Check your email for the reset link.");
    } else if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(error.message);
      else await navigate({ to: "/" });
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: { full_name: get("full_name"), bio: get("bio"), skills: list(get("skills")), interests: list(get("interests")) },
        },
      });
      if (error) setMessage(error.message);
      else if (data.session) await navigate({ to: "/" });
      else setMessage("Check your email to confirm your account.");
    }
    setBusy(false);
  }

  return (
    <main className="page max-w-md py-12">
      <Link to="/" className="text-sm underline">Back home</Link>
      <h1 className="my-4 text-3xl font-bold">{titles[mode]}</h1>
      <form onSubmit={submit} className="surface space-y-3 p-6">
        {mode === "signup" && <input name="full_name" required maxLength={80} placeholder="Full name" className={field} />}
        <input name="email" type="email" required placeholder="Email" className={field} />
        {mode !== "forgot" && <input name="password" type="password" required minLength={8} placeholder="Password (8+ characters)" className={field} />}
        {mode === "signup" && (
          <>
            <input name="skills" required placeholder="Main skills, comma separated" className={field} />
            <input name="interests" required placeholder="Interests, comma separated" className={field} />
            <textarea name="bio" required maxLength={400} placeholder="Short bio" className={field} />
          </>
        )}
        <button disabled={busy} className="w-full rounded-full bg-cta py-3 font-semibold text-cta-foreground disabled:opacity-60">
          {busy ? "Please wait..." : titles[mode]}
        </button>
        <p role="status" className="text-sm">{message}</p>
      </form>
      <div className="mt-4 flex gap-4 text-sm underline">
        {(Object.keys(titles) as (keyof typeof titles)[]).filter((m) => m !== mode).map((m) => (
          <button key={m} onClick={() => { setMode(m); setMessage(""); }} className="underline">{titles[m]}</button>
        ))}
      </div>
    </main>
  );
}
