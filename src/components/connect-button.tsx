import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// new tables are not in the generated types yet
const db = supabase as any;
const style = "rounded-xl px-4 py-2 text-sm font-semibold";

export function ConnectButton({ personId }: { personId: string }) {
  const [failed, setFailed] = useState("");
  const { data, refetch } = useQuery({
    queryKey: ["mine", "connections"],
    queryFn: async () => {
      const { data: auth } = await supabase.auth.getSession();
      const uid = auth.session?.user.id;
      if (!uid) return null;
      const { data, error } = await db.from("connections").select("*");
      if (error) throw error;
      return { uid, list: data as any[] };
    },
  });
  if (data === null) return <Link to="/auth" className={`${style} bg-cta text-cta-foreground`}>Connect</Link>;
  if (!data || data.uid === personId) return null;
  const found = data.list.find((c) => c.requester_id === personId || c.recipient_id === personId);
  if (found) {
    const label = found.status === "accepted" ? "Message" : found.requester_id === data.uid ? "Request sent" : "Answer request";
    return <Link to="/network" className={`${style} border border-primary text-primary`}>{label}</Link>;
  }
  return (
    <>
      <button className={`${style} bg-cta text-cta-foreground`} onClick={async () => { const { error } = await db.from("connections").insert({ requester_id: data.uid, recipient_id: personId }); setFailed(error ? error.message : ""); await refetch(); }}>Connect</button>
      {failed && <span role="alert" className="text-sm">{failed}</span>}
    </>
  );
}
