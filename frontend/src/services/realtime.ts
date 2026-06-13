import { createClient } from "@supabase/supabase-js";
import type { Save } from "../types";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string
);

export type RealtimePayload = {
  eventType: "INSERT" | "UPDATE" | "DELETE";
  new: Save;
  old: Partial<Save>;
};

export function subscribeToSaves(onUpdate: (payload: RealtimePayload) => void) {
  const channel = supabase
    .channel("saves-changes")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "saves" },
      (payload) => onUpdate(payload as unknown as RealtimePayload)
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
