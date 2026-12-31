import { describe, expect, it } from "vitest";

import { computeProgress, isOverdue, openPositions } from "@/lib/progress";

const today = "2027-01-10";

describe("task progress", () => {
  it("counts completed, pending and overdue tasks and the overall percent", () => {
    const result = computeProgress(
      [
        { status: "completed", due_date: "2027-01-01", assignee_id: "a" },
        { status: "in_progress", due_date: "2027-01-05", assignee_id: "a" },
        { status: "todo", due_date: "2027-02-01", assignee_id: "b" },
        { status: "todo", due_date: null, assignee_id: null },
      ],
      ["a", "b", "c"],
      today,
    );
    expect(result).toMatchObject({ total: 4, completed: 1, pending: 3, overdue: 1, percent: 25 });
    expect(result.members).toEqual([
      { userId: "a", assigned: 2, completed: 1, inProgress: 1, overdue: 1 },
      { userId: "b", assigned: 1, completed: 0, inProgress: 0, overdue: 0 },
      { userId: "c", assigned: 0, completed: 0, inProgress: 0, overdue: 0 },
    ]);
  });

  it("shows 0% for a team with no tasks", () => {
    expect(computeProgress([], ["a"], today).percent).toBe(0);
  });

  it("never marks a completed task as overdue, or one due today", () => {
    expect(isOverdue({ status: "completed", due_date: "2026-12-01" }, today)).toBe(false);
    expect(isOverdue({ status: "todo", due_date: today }, today)).toBe(false);
    expect(isOverdue({ status: "todo", due_date: "2027-01-09" }, today)).toBe(true);
  });
});

describe("open positions", () => {
  it("subtracts joined members, not counting the leader", () => {
    expect(openPositions({ members_needed: 4, status: "recruiting", memberCount: 3 })).toBe(2);
    expect(openPositions({ members_needed: 2, status: "recruiting", memberCount: 5 })).toBe(0);
  });

  it("is zero for completed teams", () => {
    expect(openPositions({ members_needed: 4, status: "completed", memberCount: 1 })).toBe(0);
  });
});
