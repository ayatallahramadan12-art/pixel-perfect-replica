// Rules for open positions and team progress. Covered by src/test/progress.test.ts.

export type ProgressTask = {
  status: string;
  due_date: string | null;
  assignee_id: string | null;
};

export type MemberSummary = {
  userId: string;
  assigned: number;
  completed: number;
  inProgress: number;
  overdue: number;
};

export type TeamProgress = {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  percent: number;
  members: MemberSummary[];
};

/** Today's date as YYYY-MM-DD in the visitor's local time. */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** A task is overdue when it has a due date before today and is not completed. */
export function isOverdue(task: Pick<ProgressTask, "status" | "due_date">, today: string): boolean {
  return task.status !== "completed" && task.due_date !== null && task.due_date < today;
}

/**
 * Progress comes only from real tasks: completed / total. Pending means not completed
 * (overdue tasks are also pending). Members are listed even with no tasks.
 */
export function computeProgress(
  tasks: ProgressTask[],
  memberIds: string[],
  today: string,
): TeamProgress {
  const completed = tasks.filter((t) => t.status === "completed").length;
  const overdue = tasks.filter((t) => isOverdue(t, today)).length;
  const total = tasks.length;
  const members = memberIds.map((userId) => {
    const mine = tasks.filter((t) => t.assignee_id === userId);
    return {
      userId,
      assigned: mine.length,
      completed: mine.filter((t) => t.status === "completed").length,
      inProgress: mine.filter((t) => t.status === "in_progress").length,
      overdue: mine.filter((t) => isOverdue(t, today)).length,
    };
  });
  return {
    total,
    completed,
    pending: total - completed,
    overdue,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
    members,
  };
}

/**
 * Open positions = teammates wanted besides the leader, minus members who already
 * joined. Completed teams never have open positions.
 */
export function openPositions(team: {
  members_needed: number;
  status: string;
  memberCount: number;
}): number {
  if (team.status === "completed") return 0;
  const joined = Math.max(0, team.memberCount - 1);
  return Math.max(0, team.members_needed - joined);
}
