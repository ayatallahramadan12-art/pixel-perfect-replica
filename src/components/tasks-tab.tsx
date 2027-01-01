import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

// the new task columns are not in the generated types yet
const db = supabase as any;
const field = "w-full rounded-xl border border-input bg-card px-3 py-2";
const btn = "rounded-xl bg-cta px-4 py-2 font-semibold text-cta-foreground";
const columns = [["todo", "To Do"], ["in_progress", "In Progress"], ["review", "In Review"], ["completed", "Done"]] as const;
const colors: Record<string, string> = { high: "bg-red-100 text-red-800", medium: "bg-amber-100 text-amber-800", low: "bg-mint-soft text-primary" };

type Props = { teamId: string; uid: string; isLeader: boolean; members: any[]; tasks: any[]; run: (action: PromiseLike<{ error: { message: string } | null }>) => Promise<void> };

export function TasksTab({ teamId, uid, isLeader, members, tasks, run }: Props) {
  const [editing, setEditing] = useState<any>(null);
  const [onlyMine, setOnlyMine] = useState(false);
  const byId = (id: string | null) => tasks.find((t) => t.id === id);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const row = { title: v.title, description: v.description, priority: v.priority, assignee_id: v.assignee || null, due_date: v.due || null, depends_on: v.depends || null, attachment_url: v.attachment || null };
    await run(editing ? db.from("tasks").update(row).eq("id", editing.id) : db.from("tasks").insert({ ...row, team_id: teamId }));
    setEditing(null);
    form.reset();
  }

  return (
    <>
      {isLeader && (
        <form key={editing?.id ?? "new"} onSubmit={save} className="surface grid gap-2 p-5 md:grid-cols-4">
          <input name="title" required defaultValue={editing?.title} placeholder="Task title" className={field} />
          <input name="description" defaultValue={editing?.description} placeholder="Description" className={field} />
          <select name="assignee" aria-label="Assignee" defaultValue={editing?.assignee_id ?? ""} className={field}>
            <option value="">Unassigned</option>
            {members.map((m) => <option key={m.id} value={m.user_id}>{m.profiles?.full_name}</option>)}
          </select>
          <select name="priority" aria-label="Priority" defaultValue={editing?.priority ?? "medium"} className={field}>
            <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
          </select>
          <input name="due" type="date" aria-label="Due date" defaultValue={editing?.due_date ?? ""} className={field} />
          <select name="depends" aria-label="Depends on" defaultValue={editing?.depends_on ?? ""} className={field}>
            <option value="">No dependency</option>
            {tasks.filter((t) => t.id !== editing?.id).map((t) => <option key={t.id} value={t.id}>After: {t.title}</option>)}
          </select>
          <input name="attachment" type="url" pattern="https?://.*" defaultValue={editing?.attachment_url ?? ""} placeholder="Attachment link" className={field} />
          <button className={btn}>{editing ? "Save changes" : "Add task"}</button>
          {editing && <button type="button" onClick={() => setEditing(null)} className="text-sm underline">Cancel</button>}
        </form>
      )}
      <label className="flex gap-2 font-semibold"><input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />My tasks only</label>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {columns.map(([status, title]) => {
          const list = tasks.filter((t) => t.status === status && (!onlyMine || t.assignee_id === uid));
          return (
            <section key={status} className="rounded-2xl bg-mint-soft p-4">
              <h2 className="font-bold">{title} ({list.length})</h2>
              {list.length === 0 && <p className="mt-3 text-sm text-muted-foreground">No tasks</p>}
              {list.map((t) => {
                const blocker = byId(t.depends_on);
                const blocked = blocker && blocker.status !== "completed";
                return (
                  <article key={t.id} className="surface mt-3 p-4">
                    <span className={`rounded-full px-2 py-1 text-xs font-bold capitalize ${colors[t.priority ?? "medium"]}`}>{t.priority ?? "medium"}</span>
                    <p className="mt-2 font-semibold">{t.title}</p>
                    <p className="text-sm text-muted-foreground">{t.description}</p>
                    <p className="mt-2 text-xs">{members.find((m) => m.user_id === t.assignee_id)?.profiles?.full_name ?? "Unassigned"} {t.due_date}</p>
                    {blocked && <p className="mt-1 text-xs font-semibold">Waiting for: {blocker.title}</p>}
                    {/^https?:/i.test(t.attachment_url ?? "") && <a href={t.attachment_url} target="_blank" rel="noreferrer" className="text-xs underline">Attachment</a>}
                    {(isLeader || t.assignee_id === uid) && (
                      <select aria-label="Status" value={t.status} onChange={(e) => run(db.from("tasks").update({ status: e.target.value }).eq("id", t.id))} className={`${field} mt-2`}>
                        {columns.map(([value, label]) => <option key={value} value={value} disabled={value === "completed" && blocked}>{label}</option>)}
                      </select>
                    )}
                    {isLeader && (
                      <div className="mt-2 flex gap-3 text-xs underline">
                        <button onClick={() => setEditing(t)}>Edit</button>
                        <button onClick={() => run(db.from("tasks").delete().eq("id", t.id))}>Delete</button>
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          );
        })}
      </div>
    </>
  );
}
