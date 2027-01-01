import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Tags } from "@/components/layout";
import { supabase } from "@/integrations/supabase/client";

export function useTeams() {
  return useQuery({
    queryKey: ["teams-with-members"],
    queryFn: async () => {
      const { data, error } = await supabase.from("teams").select("*, team_members(user_id, profiles!team_members_user_id_fkey(full_name))").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function TeamCard({ team }: { team: NonNullable<ReturnType<typeof useTeams>["data"]>[number] }) {
  return (
    <article className="surface surface-hover flex flex-col p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow text-muted-foreground">{team.category}</span>
        <span className="rounded-full bg-mint-soft px-3 py-1 text-xs font-semibold capitalize text-primary">{team.status.replace("_", " ")}</span>
      </div>
      <h3 dir="auto" className="mt-3 text-2xl font-bold">{team.name}</h3>
      <p dir="auto" className="mt-2 line-clamp-2 text-muted-foreground">{team.description || team.project_title}</p>
      <Tags items={team.required_skills} />
      <div className="mt-5 flex items-center">
        {team.team_members.slice(0, 4).map((m) => (
          <span key={m.user_id} title={m.profiles?.full_name} className="-mr-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-card bg-primary text-sm font-bold text-primary-foreground">{m.profiles?.full_name.charAt(0).toUpperCase()}</span>
        ))}
        <span className="ml-4 text-sm">{team.team_members.length} {team.team_members.length === 1 ? "member" : "members"}</span>
      </div>
      <p className="mt-3 text-sm"><span className="font-semibold">Open positions:</span> {team.open_roles.join(", ") || "None"}</p>
      <div className="mt-auto flex gap-3 pt-5 text-sm font-semibold">
        <Link to="/team/$id" params={{ id: team.id }} className="flex-1 rounded-xl border border-primary py-3 text-center text-primary">View Details</Link>
        {team.status === "recruiting" && <Link to="/team/$id" params={{ id: team.id }} className="flex-1 rounded-xl bg-cta py-3 text-center text-cta-foreground">Join Team</Link>}
      </div>
    </article>
  );
}
