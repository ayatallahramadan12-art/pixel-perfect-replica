import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { PersonListItem, ProfileDetails, Skill, TeamWithPeople } from "./types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TEAM_SELECT =
  "*, leader:profiles!teams_leader_id_fkey(id, full_name, avatar_url), team_members(*, profiles!team_members_user_id_fkey(id, full_name, avatar_url))";

const idInput = (d: unknown) => z.object({ id: z.string() }).parse(d);

export const listTeams = createServerFn({ method: "GET" }).handler(async () => {
  const { supabasePublic } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabasePublic
    .from("teams")
    .select(TEAM_SELECT)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(200);
  if (error) throw new Error("Could not load teams");
  return data as unknown as TeamWithPeople[];
});

export const getTeam = createServerFn({ method: "GET" })
  .inputValidator(idInput)
  .handler(async ({ data: input }) => {
    if (!UUID.test(input.id)) return null;
    const { supabasePublic } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabasePublic
      .from("teams")
      .select(TEAM_SELECT)
      .eq("id", input.id)
      .maybeSingle();
    if (error) throw new Error("Could not load this team");
    return data as unknown as TeamWithPeople | null;
  });

export const listPeople = createServerFn({ method: "GET" }).handler(async () => {
  const { supabasePublic } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabasePublic
    .from("profiles")
    .select("*, team_members(count), contribution_records(count)")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(200);
  if (error) throw new Error("Could not load people");
  return data as unknown as PersonListItem[];
});

export const getProfileDetails = createServerFn({ method: "GET" })
  .inputValidator(idInput)
  .handler(async ({ data: input }): Promise<ProfileDetails | null> => {
    if (!UUID.test(input.id)) return null;
    const { supabasePublic } = await import("@/integrations/supabase/client.server");
    const [profile, memberships, contributions] = await Promise.all([
      supabasePublic.from("profiles").select("*").eq("id", input.id).maybeSingle(),
      supabasePublic
        .from("team_members")
        .select(
          "id, role, responsibility, joined_at, teams!team_members_team_id_fkey(id, name, project_title, category, status)",
        )
        .eq("user_id", input.id)
        .order("joined_at", { ascending: false }),
      supabasePublic
        .from("contribution_records")
        .select(
          "id, task_title, completed_at, team_id, teams!contribution_records_team_id_fkey(id, name, project_title)",
        )
        .eq("user_id", input.id)
        .order("completed_at", { ascending: false })
        .limit(100),
    ]);
    if (profile.error || memberships.error || contributions.error) {
      throw new Error("Could not load this profile");
    }
    if (!profile.data) return null;
    return {
      profile: profile.data,
      memberships: memberships.data as unknown as ProfileDetails["memberships"],
      contributions: contributions.data as unknown as ProfileDetails["contributions"],
    };
  });

export const listSkills = createServerFn({ method: "GET" }).handler(async (): Promise<Skill[]> => {
  const { supabasePublic } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabasePublic.from("skills").select("*").order("name");
  if (error) return [];
  return data;
});
