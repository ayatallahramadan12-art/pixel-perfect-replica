import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({ component: ResetPassword });

function ResetPassword() {
  const [message, setMessage] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    const { error } = await supabase.auth.updateUser({ password });
    setMessage(error ? error.message : "Password updated.");
  }

  return (
    <main className="page max-w-md py-12">
      <h1 className="mb-4 text-3xl font-bold">New password</h1>
      <form onSubmit={submit} className="surface space-y-3 p-6">
        <input name="password" type="password" required minLength={8} placeholder="New password" className="w-full rounded-xl border border-input bg-card px-4 py-3" />
        <button className="w-full rounded-full bg-cta py-3 font-semibold text-cta-foreground">Save</button>
        <p role="status" className="text-sm">{message}</p>
      </form>
      <Link to="/" className="mt-4 inline-block text-sm underline">Back home</Link>
    </main>
  );
}
