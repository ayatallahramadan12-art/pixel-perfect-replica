import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import {
  getProfileDetails,
  getTeam,
  listPeople,
  listSkills,
  listTeams,
} from "./public.functions";
import type {
  Agreement,
  ExternalLink,
  JoinRequest,
  Milestone,
  Profile,
  ProfileLite,
  Task,
  Team,
  TeamWithPeople,
} from "./types";

// ---------- Public data (server-rendered) ----------
export const teamsQuery = queryOptions({ queryKey: ["teams"], queryFn: () => listTeams() });

export const teamQuery = (id: string) =>
  queryOptions({ queryKey: ["team", id], queryFn: () => getTeam({ data: { id } }) });

export const peopleQuery = queryOptions({ queryKey: ["people"], queryFn: () => listPeople() });

export const profileQuery = (id: string) =>
  queryOptions({ queryKey: ["profile", id], queryFn: () => getProfileDetails({ data: { id } }) });

export const skillsQuery = queryOptions({
  queryKey: ["skills"],
  queryFn: () => listSkills(),
  staleTime: 1000 * 60 * 30,
});

// ---------- Signed-in data (browser, protected by access rules) ----------
function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

export const myProfileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["mine", "profile", userId],
    queryFn: async (): Promise<Profile | null> =>
      check(await supabase.from("profiles").select("*").eq("id", userId).maybeSingle()),
  });

export type MyMembership = {
  id: string;
  role: string;
  responsibility: string;
  agreed_at: string | null;
  teams: Team | null;
};

export const myMembershipsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["mine", "memberships", userId],
    queryFn: async () =>
      check(
        await supabase
          .from("team_members")
          .select("id, role, responsibility, agreed_at, teams!team_members_team_id_fkey(*)")
          .eq("user_id", userId)
          .order("joined_at", { ascending: false }),
      ) as unknown as MyMembership[],
  });

export type RequestWithContext = JoinRequest & {
  teams: Pick<Team, "id" | "name" | "project_title" | "leader_id"> | null;
  profiles: (ProfileLite & { skills: string[] }) | null;
};

/** Every request or invitation the signed-in user can see: their own and their teams'. */
export const myRequestsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["mine", "requests", userId],
    queryFn: async () =>
      check(
        await supabase
          .from("join_requests")
          .select(
            "*, teams!join_requests_team_id_fkey(id, name, project_title, leader_id), profiles!join_requests_user_id_fkey(id, full_name, avatar_url, skills)",
          )
          .order("created_at", { ascending: false })
          .limit(200),
      ) as unknown as RequestWithContext[],
  });

export type TaskWithAssignee = Task & { assignee: ProfileLite | null };

export type Workspace = {
  team: TeamWithPeople;
  agreement: Agreement | null;
  milestones: Milestone[];
  tasks: TaskWithAssignee[];
  links: ExternalLink[];
};

export const workspaceQuery = (teamId: string) =>
  queryOptions({
    queryKey: ["mine", "workspace", teamId],
    queryFn: async (): Promise<Workspace | null> => {
      const [team, agreement, milestones, tasks, links] = await Promise.all([
        supabase
          .from("teams")
          .select(
            "*, leader:profiles!teams_leader_id_fkey(id, full_name, avatar_url), team_members(*, profiles!team_members_user_id_fkey(id, full_name, avatar_url))",
          )
          .eq("id", teamId)
          .maybeSingle(),
        supabase.from("team_agreements").select("*").eq("team_id", teamId).maybeSingle(),
        supabase
          .from("project_milestones")
          .select("*")
          .eq("team_id", teamId)
          .order("due_date", { ascending: true, nullsFirst: false })
          .order("created_at"),
        supabase
          .from("tasks")
          .select("*, assignee:profiles!tasks_assignee_id_fkey(id, full_name, avatar_url)")
          .eq("team_id", teamId)
          .order("created_at")
          .limit(500),
        supabase.from("external_links").select("*").eq("team_id", teamId).order("created_at"),
      ]);
      const teamData = check(team) as unknown as TeamWithPeople | null;
      if (!teamData) return null;
      return {
        team: teamData,
        agreement: check(agreement),
        milestones: check(milestones),
        tasks: check(tasks) as unknown as TaskWithAssignee[],
        links: check(links),
      };
    },
  });
