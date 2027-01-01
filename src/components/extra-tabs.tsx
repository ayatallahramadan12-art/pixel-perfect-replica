import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactElement } from "react";
import { Availability } from "@/components/availability";
import { Activity, TeamRules } from "@/components/rules-activity";
import { supabase } from "@/integrations/supabase/client";

// new tables are not in the generated types yet
const db = supabase as any;
const field = "w-full rounded-xl border border-input bg-card px-3 py-2";
const btn = "rounded-xl bg-cta px-4 py-2 font-semibold text-cta-foreground";

type Props = { teamId: string; uid: string; isLeader: boolean };

function Decisions({ teamId, uid, isLeader }: Props) {
  const [message, setMessage] = useState("");
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["mine", "decisions", teamId],
    refetchInterval: 5000,
    queryFn: async () => {
      const { data, error } = await db.from("decisions").select("*, decision_votes(user_id, choice)").eq("team_id", teamId).order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  async function run(action: PromiseLike<{ error: { message: string } | null }>) {
    const result = await action;
    setMessage(result.error ? result.error.message : "Saved.");
    await refetch();
    return !result.error;
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const options = [...new Set(String(f.get("options")).split(",").map((s) => s.trim()).filter(Boolean))];
    if (options.length < 2) return setMessage("Add at least two different options.");
    if (await run(db.from("decisions").insert({ team_id: teamId, question: String(f.get("question")).trim(), options }))) form.reset();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={create} className="surface grid gap-2 p-5 md:grid-cols-3">
        <input name="question" dir="auto" required placeholder="What should we decide?" className={field} />
        <input name="options" dir="auto" required placeholder="Options, comma separated" className={field} />
        <button className={btn}>Create poll</button>
      </form>
      <p role="status">{message}</p>
      {isPending && <p>Loading...</p>}
      {error && <p role="alert">Could not load decisions.</p>}
      {data?.length === 0 && <p>No decisions yet.</p>}
      {data?.map((d) => (
        <section key={d.id} className="surface p-5">
          <h3 dir="auto" className="text-lg font-bold">{d.question}</h3>
          {d.final_choice && <p className="mt-1 font-semibold text-primary">Final decision: {d.final_choice}</p>}
          {d.options.map((option: string) => {
            const count = d.decision_votes.filter((v: any) => v.choice === option).length;
            const mine = d.decision_votes.some((v: any) => v.user_id === uid && v.choice === option);
            return (
              <div key={option} className="mt-3 flex items-center gap-3">
                <button disabled={!!d.final_choice} onClick={() => run(db.from("decision_votes").upsert({ decision_id: d.id, user_id: uid, choice: option }))} className={`flex-1 rounded-xl border p-3 text-left ${mine ? "border-primary bg-mint-soft font-bold" : ""}`}>{option} · {count} votes</button>
                {isLeader && !d.final_choice && <button onClick={() => run(db.from("decisions").update({ final_choice: option }).eq("id", d.id))} className="text-sm underline">Make final</button>}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}

// add new workspace tabs here
export const extraTabs: Record<string, (props: Props) => ReactElement> = { Decisions, Availability, "Team Rules": TeamRules, Activity };
