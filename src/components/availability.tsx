import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

// new tables are not in the generated types yet
const db = supabase as any;
const field = "w-full rounded-xl border border-input bg-card px-3 py-2";
const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function Availability({ teamId, uid }: { teamId: string; uid: string }) {
  const [message, setMessage] = useState("");
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["mine", "availability", teamId],
    refetchInterval: 5000,
    queryFn: async () => {
      const [slots, members] = await Promise.all([
        db.from("availability").select("*, profiles(full_name)").eq("team_id", teamId).order("from_time"),
        supabase.from("team_members").select("user_id").eq("team_id", teamId),
      ]);
      const failed = slots.error ?? members.error;
      if (failed) throw failed;
      return { slots: slots.data as any[], total: members.data?.length ?? 0 };
    },
  });

  async function run(action: PromiseLike<{ error: { message: string } | null }>) {
    const result = await action;
    setMessage(result.error ? result.error.message : "Saved.");
    await refetch();
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const from = String(f.get("from"));
    const to = String(f.get("to"));
    if (to <= from) return setMessage("End time must be after start time.");
    await run(db.from("availability").upsert({ team_id: teamId, user_id: uid, day: Number(f.get("day")), from_time: from, to_time: to }));
  }

  return (
    <div className="space-y-4">
      <form onSubmit={save} className="surface grid gap-2 p-5 md:grid-cols-4">
        <select name="day" aria-label="Day" className={field}>{days.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
        <input name="from" type="time" required aria-label="From" className={field} />
        <input name="to" type="time" required aria-label="To" className={field} />
        <button className="rounded-xl bg-cta px-4 py-2 font-semibold text-cta-foreground">Save my time</button>
      </form>
      <p role="status">{message}</p>
      {isPending && <p>Loading...</p>}
      {error && <p role="alert">Could not load availability.</p>}
      {data?.slots.length === 0 && <p>No one has added their times yet.</p>}
      {days.map((day, i) => {
        const slots = data?.slots.filter((s) => s.day === i) ?? [];
        if (slots.length === 0) return null;
        const start = slots.map((s) => s.from_time).sort().at(-1).slice(0, 5);
        const end = slots.map((s) => s.to_time).sort()[0].slice(0, 5);
        return (
          <section key={day} className="surface p-5">
            <h3 className="font-bold">{day}</h3>
            {slots.map((s) => (
              <p key={s.user_id} className="mt-1">
                {s.profiles?.full_name}: {s.from_time.slice(0, 5)} to {s.to_time.slice(0, 5)}
                {s.user_id === uid && <button onClick={() => run(db.from("availability").delete().match({ team_id: teamId, user_id: uid, day: i }))} className="ml-3 text-xs underline">Remove</button>}
              </p>
            ))}
            <p className="mt-3 rounded-xl bg-mint-soft p-3 font-semibold text-primary">
              {slots.length < 2 ? "Waiting for more members." : start < end ? `Overlap for ${slots.length} of ${data!.total} members: ${start} to ${end}` : "No common time on this day."}
            </p>
          </section>
        );
      })}
    </div>
  );
}
