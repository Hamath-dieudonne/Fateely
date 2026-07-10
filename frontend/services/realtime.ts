import { createClient } from "@supabase/supabase-js";
import type { Save } from "./api";

export const supabase = createClient(
  (process.env.NEXT_PUBLIC_SUPABASE_URL as string) || "",
  (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string) || ""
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
