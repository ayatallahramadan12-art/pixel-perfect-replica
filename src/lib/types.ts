import type { Tables } from "@/integrations/supabase/types";

export type Profile = Tables<"profiles">;
export type Team = Tables<"teams">;
export type TeamMember = Tables<"team_members">;
export type JoinRequest = Tables<"join_requests">;
export type Task = Tables<"tasks">;
export type Milestone = Tables<"project_milestones">;
export type ExternalLink = Tables<"external_links">;
export type Agreement = Tables<"team_agreements">;
export type Skill = Tables<"skills">;

export type ProfileLite = Pick<Profile, "id" | "full_name" | "avatar_url">;

export type MemberWithProfile = TeamMember & { profiles: ProfileLite | null };

export type TeamWithPeople = Team & {
  leader: ProfileLite | null;
  team_members: MemberWithProfile[];
};

export type PersonListItem = Profile & {
  team_members: { count: number }[];
  contribution_records: { count: number }[];
};

export type TeamLite = Pick<Team, "id" | "name" | "project_title" | "category" | "status">;

export type ProfileMembership = Pick<TeamMember, "id" | "role" | "responsibility" | "joined_at"> & {
  teams: TeamLite | null;
};

export type ProfileContribution = {
  id: string;
  task_title: string;
  completed_at: string;
  team_id: string;
  teams: Pick<Team, "id" | "name" | "project_title"> | null;
};

export type ProfileDetails = {
  profile: Profile;
  memberships: ProfileMembership[];
  contributions: ProfileContribution[];
};

export type TeamStatus = "recruiting" | "in_progress" | "completed";
export type TaskStatus = "todo" | "in_progress" | "completed";
export type LinkKind = "whatsapp" | "discord" | "drive" | "github" | "figma" | "other";
