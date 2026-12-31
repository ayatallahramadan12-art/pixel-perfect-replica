import type { LinkKind, TaskStatus, TeamStatus } from "./types";

export const CATEGORIES = [
  "Web Development",
  "Mobile App",
  "AI & Data",
  "Design",
  "Hardware & IoT",
  "Business & Marketing",
  "Social Impact",
  "Game Development",
  "Research",
  "Other",
] as const;

export const TEAM_STATUS: Record<TeamStatus, { label: string; variant: "lime" | "mint" | "muted" }> = {
  recruiting: { label: "Recruiting", variant: "lime" },
  in_progress: { label: "In progress", variant: "mint" },
  completed: { label: "Completed", variant: "muted" },
};

export const TASK_STATUS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  completed: "Completed",
};

export const TASK_COLUMNS: TaskStatus[] = ["todo", "in_progress", "completed"];

export const LINK_KINDS: Record<LinkKind, string> = {
  whatsapp: "WhatsApp",
  discord: "Discord",
  drive: "Google Drive",
  github: "GitHub",
  figma: "Figma",
  other: "Other",
};

export const INTEREST_SUGGESTIONS = [
  "EdTech",
  "HealthTech",
  "Sustainability",
  "E-commerce",
  "Startups",
  "Social Impact",
  "AI",
  "Open Source",
  "Mobile Apps",
  "Web Apps",
  "Hardware",
  "Gaming",
  "FinTech",
  "Research",
  "Hackathons",
];

export function asTeamStatus(value: string): TeamStatus {
  return value === "in_progress" || value === "completed" ? value : "recruiting";
}

export function asTaskStatus(value: string): TaskStatus {
  return value === "in_progress" || value === "completed" ? value : "todo";
}

export function asLinkKind(value: string): LinkKind {
  return value in LINK_KINDS ? (value as LinkKind) : "other";
}
