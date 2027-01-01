import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Layout } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({ component: AuthPage });

const field = "mt-1 w-full rounded-xl border border-input bg-card px-4 py-3 font-normal";
const titles = { login: "Welcome back", signup: "Create your account", forgot: "Reset your password" };
const actions = { login: "Log in", signup: "Sign up", forgot: "Send reset link" };
const list = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);

function AuthPage() {
  const [mode, setMode] = useState<keyof typeof titles>("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const navigate = useNavigate();
  const change = (next: keyof typeof titles) => { setMode(next); setMessage(""); };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const email = get("email");
    const password = String(f.get("password") ?? "");
    setBusy(true);
    setMessage("");
    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
      setMessage(error ? error.message : "Check your email for the reset link.");
    } else if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(error.message);
      else await navigate({ to: "/profile" });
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
      else if (data.session) await navigate({ to: "/profile" });
      else setMessage("Check your email to confirm your account, then log in.");
    }
    setBusy(false);
  }

  const input = (name: string, label: string, type = "text", placeholder = "") => (
    <label className="block text-sm font-semibold">{label}
      <input name={name} type={type} required placeholder={placeholder} minLength={name === "password" && mode === "signup" ? 8 : undefined} className={field} />
    </label>
  );

  return (
    <Layout>
      <div className="grid min-h-full md:grid-cols-2">
        <aside className="hidden flex-col justify-center bg-primary-deep p-12 text-primary-foreground md:flex">
          <p className="text-5xl font-extrabold leading-tight">You Don’t Build <span className="block text-[#C7F464]">Alone.</span></p>
          <p className="mt-4 text-lg opacity-90">Find your people, build your team, and keep moving.</p>
          <img src="/hero.svg" alt="" className="mt-8 max-w-md rounded-3xl bg-white p-4" />
        </aside>
        <div className="mx-auto w-full max-w-md px-4 py-12">
          <h1 className="text-3xl font-bold">{titles[mode]}</h1>
          <div className="my-6 grid grid-cols-2 gap-1 rounded-xl bg-mint-soft p-1">
            {(["login", "signup"] as const).map((m) => <button key={m} type="button" onClick={() => change(m)} className={`rounded-lg py-2 font-semibold ${mode === m ? "bg-white shadow" : ""}`}>{actions[m]}</button>)}
          </div>
          <form key={mode} onSubmit={submit} className="surface space-y-4 p-6">
            {mode === "signup" && input("full_name", "Full name")}
            {input("email", "Email", "email", "you@example.com")}
            {mode !== "forgot" && input("password", "Password", show ? "text" : "password", mode === "signup" ? "8+ characters" : "")}
            {mode !== "forgot" && <label className="flex gap-2 text-sm"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label>}
            {mode === "signup" && (
              <>
                {input("skills", "Main skills", "text", "React, Design")}
                {input("interests", "Interests", "text", "Education, AI")}
                <label className="block text-sm font-semibold">Short bio<textarea name="bio" required maxLength={400} className={field} /></label>
              </>
            )}
            <button disabled={busy} className="w-full rounded-xl bg-cta py-3 font-semibold text-cta-foreground disabled:opacity-60">{busy ? "Please wait..." : actions[mode]}</button>
            <p role="status" className="text-sm">{message}</p>
            {mode === "login" && <button type="button" onClick={() => change("forgot")} className="text-sm underline">Forgot password?</button>}
          </form>
        </div>
      </div>
    </Layout>
  );
}
