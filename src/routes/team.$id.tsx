import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Layout, Tags } from "@/components/layout";
import { TeamCircle } from "@/components/team-circle";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/team/$id")({ component: TeamPage });

const field = "w-full rounded-xl border border-input bg-card px-4 py-3";

function TeamPage() {
  const { id } = Route.useParams();
  const [message, setMessage] = useState("");
  const { data, isPending, refetch } = useQuery({
    queryKey: ["mine", "team", id],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getSession();
      const uid = auth.session?.user.id;
      const [team, members, requests] = await Promise.all([
        supabase.from("teams").select("*").eq("id", id).single(),
        supabase.from("team_members").select("*, profiles!team_members_user_id_fkey(full_name)").eq("team_id", id),
        uid ? supabase.from("join_requests").select("*, profiles!join_requests_user_id_fkey(full_name)").eq("team_id", id).eq("status", "pending") : null,
      ]);
      if (team.error) throw team.error;
      return { uid, team: team.data, members: members.data ?? [], requests: requests?.data ?? [] };
    },
  });

  if (isPending || !data) return <Layout><p className="page py-10">{isPending ? "Loading..." : "Could not load this team."}</p></Layout>;
  const { uid, team, members, requests } = data;
  const isLeader = uid === team.leader_id;
  const isMember = members.some((m) => m.user_id === uid);
  const pending = requests.some((r) => r.user_id === uid);
  const filled = members.map((m) => m.responsibility?.toLowerCase());
  const missing = team.open_roles.filter((role) => !filled.includes(role.toLowerCase()));

  async function join(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.from("join_requests").insert({ team_id: id, user_id: uid!, desired_role: String(f.get("role")), message: String(f.get("message")) });
    setMessage(error ? error.message : "Request sent.");
    await refetch();
  }

  async function answer(requestId: string, status: "accepted" | "declined") {
    const { error } = await supabase.from("join_requests").update({ status }).eq("id", requestId);
    setMessage(error ? error.message : `Request ${status}.`);
    await refetch();
  }

  return (
    <Layout>
      <div className="page max-w-3xl space-y-5 py-10">
        <section className="surface p-6">
          <span className="eyebrow text-muted-foreground">{team.category} · {team.status.replace("_", " ")}</span>
          <h1 className="mt-2 text-3xl font-bold">{team.name}</h1>
          <p className="font-semibold">{team.project_title}</p>
          <p className="mt-3 text-muted-foreground">{team.description}</p>
          <Tags items={team.required_skills} />
          <p className="mt-3 text-sm">{team.commitment_hours} hours per week</p>
        </section>
        <section className="surface p-6">
          <h2 className="text-xl font-bold">The circle</h2>
          <TeamCircle project={team.name} members={members.map((m) => ({ name: m.profiles?.full_name ?? "Member", label: m.responsibility || m.role }))} missing={missing} />
          <p className="text-center text-sm">{missing.length ? `Missing: ${missing.join(", ")}` : "The circle is complete."}</p>
        </section>
        <p role="status">{message}</p>
        {isLeader && (
          <section className="surface p-6">
            <h2 className="text-xl font-bold">Join requests</h2>
            {requests.length === 0 && <p className="mt-2">No pending requests.</p>}
            {requests.map((r) => (
              <div key={r.id} className="mt-4 border-t pt-4">
                <p className="font-semibold">{r.profiles?.full_name} · {r.desired_role}</p>
                <p className="text-sm text-muted-foreground">{r.message}</p>
                <div className="mt-2 flex gap-3">
                  <button onClick={() => answer(r.id, "accepted")} className="rounded-full bg-cta px-4 py-2 font-semibold text-cta-foreground">Accept</button>
                  <button onClick={() => answer(r.id, "declined")} className="rounded-full border px-4 py-2">Decline</button>
                </div>
              </div>
            ))}
          </section>
        )}
        {!uid && <a href="/auth" className="underline">Log in to request to join</a>}
        {uid && !isLeader && !isMember && (pending ? <p>Your request is pending.</p> : (
          <form onSubmit={join} className="surface space-y-3 p-6">
            <h2 className="text-xl font-bold">Fill a missing piece</h2>
            <select name="role" required aria-label="Role" className={field}>
              {(missing.length ? missing : ["Member"]).map((role) => <option key={role}>{role}</option>)}
            </select>
            <textarea name="message" required placeholder="Why do you want to join?" className={field} />
            <button className="w-full rounded-full bg-cta py-3 font-semibold text-cta-foreground">Send request</button>
          </form>
        ))}
      </div>
    </Layout>
  );
}
