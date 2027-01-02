import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Layout } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/network")({ component: Network });

// new tables are not in the generated types yet
const db = supabase as any;
const btn = "rounded-xl bg-cta px-4 py-2 font-semibold text-cta-foreground";

function Network() {
  const [active, setActive] = useState("");
  const [message, setMessage] = useState("");
  const network = useQuery({
    queryKey: ["mine", "network"],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getSession();
      const uid = auth.session?.user.id;
      if (!uid) return null;
      const { data, error } = await db.from("connections").select("*, requester:profiles!connections_requester_id_fkey(full_name), recipient:profiles!connections_recipient_id_fkey(full_name)");
      if (error) throw error;
      return { uid, list: data as any[] };
    },
  });
  const chat = useQuery({
    queryKey: ["mine", "dm", active],
    enabled: active !== "",
    refetchInterval: 3000,
    queryFn: async () => {
      const { data, error } = await db.from("direct_messages").select("*").eq("connection_id", active).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data as any[]).reverse();
    },
  });
  const uid = network.data?.uid;
  const name = (c: any) => (c.requester_id === uid ? c.recipient : c.requester)?.full_name ?? "Member";
  const incoming = network.data?.list.filter((c) => c.status === "pending" && c.recipient_id === uid) ?? [];
  const connected = network.data?.list.filter((c) => c.status === "accepted") ?? [];
  const current = connected.find((c) => c.id === active);

  async function run(action: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await action;
    setMessage(error ? error.message : "");
    await network.refetch();
    return !error;
  }

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = String(new FormData(form).get("body")).trim();
    if (body && (await run(db.from("direct_messages").insert({ connection_id: active, sender_id: uid, body })))) {
      form.reset();
      await chat.refetch();
    }
  }

  return (
    <Layout>
      <div className="page py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl font-extrabold">My Network</h1>
          <Link to="/people" className={btn}>Find people</Link>
        </div>
        {network.isPending && <p>Loading...</p>}
        {network.error && <p role="alert">Could not load your network.</p>}
        {network.data === null && <Link to="/auth" className="underline">Log in to see your network</Link>}
        <p role="status">{message}</p>
        {network.data && (
          <div className="grid gap-6 md:grid-cols-[20rem_1fr]">
            <aside className="space-y-5">
              {incoming.length > 0 && (
                <section className="surface p-4">
                  <h2 className="font-bold">Requests</h2>
                  {incoming.map((c) => (
                    <div key={c.id} className="mt-3">
                      <p dir="auto">{name(c)}</p>
                      <div className="mt-2 flex gap-3">
                        <button className={btn} onClick={() => run(db.from("connections").update({ status: "accepted" }).eq("id", c.id))}>Accept</button>
                        <button className="underline" onClick={() => run(db.from("connections").delete().eq("id", c.id))}>Decline</button>
                      </div>
                    </div>
                  ))}
                </section>
              )}
              <section className="surface p-4">
                <h2 className="font-bold">Connections ({connected.length})</h2>
                {connected.length === 0 && <p className="mt-2 text-muted-foreground">No connections yet.</p>}
                {connected.map((c) => <button key={c.id} dir="auto" onClick={() => setActive(c.id)} className={`mt-2 block w-full rounded-xl px-3 py-2 text-left font-semibold ${active === c.id ? "bg-mint-soft" : ""}`}>{name(c)}</button>)}
              </section>
            </aside>
            <section className="surface p-5">
              {!current && <p className="text-muted-foreground">Choose a connection to start a conversation.</p>}
              {current && (
                <>
                  <div className="flex justify-between gap-3">
                    <h2 dir="auto" className="text-xl font-bold">{name(current)}</h2>
                    <button className="text-sm underline" onClick={() => { setActive(""); void run(db.from("connections").delete().eq("id", current.id)); }}>Remove connection</button>
                  </div>
                  <div className="my-4 flex h-96 flex-col gap-2 overflow-y-auto">
                    {chat.error && <p role="alert">Could not load messages.</p>}
                    {chat.data?.map((m) => <p key={m.id} dir="auto" className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 ${m.sender_id === uid ? "self-end bg-primary text-primary-foreground" : "self-start bg-mint-soft"}`}>{m.body}</p>)}
                  </div>
                  <form onSubmit={send} className="flex gap-2">
                    <input name="body" dir="auto" required maxLength={1000} placeholder="Write a message" className="w-full rounded-xl border border-input bg-card px-4 py-3" />
                    <button className={btn}>Send</button>
                  </form>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </Layout>
  );
}
