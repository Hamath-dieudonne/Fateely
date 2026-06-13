import { useEffect, useState } from "react";
import type { Save } from "../types";
import { fetchSaves } from "../services/api";
import { subscribeToSaves } from "../services/realtime";
import SaveCard from "./SaveCard";

interface SavesListProps {
  newSave: Save | null;
}

export default function SavesList({ newSave }: SavesListProps) {
  const [saves, setSaves] = useState<Save[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSaves()
      .then(setSaves)
      .catch(() => setError("Impossible de charger les sauvegardes."))
      .finally(() => setLoading(false));

    const unsubscribe = subscribeToSaves((payload) => {
      if (payload.eventType === "INSERT") {
        setSaves((prev) => [payload.new, ...prev]);
      }
      if (payload.eventType === "UPDATE") {
        setSaves((prev) =>
          prev.map((s) => (s.id === payload.new.id ? payload.new : s))
        );
      }
      if (payload.eventType === "DELETE") {
        setSaves((prev) => prev.filter((s) => s.id !== payload.old.id));
      }
    });

    return unsubscribe;
  }, []);

  // Inject new save from SaveForm (before Realtime fires)
  useEffect(() => {
    if (!newSave) return;
    setSaves((prev) => {
      const exists = prev.some((s) => s.id === newSave.id);
      return exists ? prev : [newSave, ...prev];
    });
  }, [newSave]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-white/40">
        <span className="animate-spin w-6 h-6 border-2 border-white/20 border-t-white/60 rounded-full mr-3" />
        Chargement...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16 text-red-400">
        <p className="text-4xl mb-3">⚠️</p>
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (saves.length === 0) {
    return (
      <div className="text-center py-16 text-white/30">
        <p className="text-5xl mb-4">📭</p>
        <p className="font-medium">Aucune sauvegarde pour l'instant</p>
        <p className="text-sm mt-1">Utilisez le formulaire ci-dessus pour commencer.</p>
      </div>
    );
  }

  const processing = saves.filter((s) => s.status === "processing");
  const ready = saves.filter((s) => s.status === "ready");
  const failed = saves.filter((s) => s.status === "failed");

  return (
    <div className="space-y-6">
      {processing.length > 0 && (
        <section id="saves-processing">
          <h3 className="text-xs font-semibold text-amber-400/80 uppercase tracking-wider mb-3">
            En cours ({processing.length})
          </h3>
          <div className="space-y-3">
            {processing.map((s) => (
              <SaveCard key={s.id} save={s} />
            ))}
          </div>
        </section>
      )}

      {ready.length > 0 && (
        <section id="saves-ready">
          <h3 className="text-xs font-semibold text-emerald-400/80 uppercase tracking-wider mb-3">
            Prêtes ({ready.length})
          </h3>
          <div className="space-y-3">
            {ready.map((s) => (
              <SaveCard key={s.id} save={s} />
            ))}
          </div>
        </section>
      )}

      {failed.length > 0 && (
        <section id="saves-failed">
          <h3 className="text-xs font-semibold text-red-400/80 uppercase tracking-wider mb-3">
            Échouées ({failed.length})
          </h3>
          <div className="space-y-3">
            {failed.map((s) => (
              <SaveCard key={s.id} save={s} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
