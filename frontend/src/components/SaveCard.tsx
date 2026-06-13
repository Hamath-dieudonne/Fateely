import { useState } from "react";
import type { Save } from "../types";
import { fetchSaveById, recordAccess } from "../services/api";

interface SaveCardProps {
  save: Save;
}

const urgencyColors: Record<string, string> = {
  high: "text-red-400 bg-red-500/10 border-red-500/20",
  medium: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  low: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
};

const contentTypeLabels: Record<string, string> = {
  job_offer: "💼 Offre d'emploi",
  program: "🎓 Programme",
  article: "📰 Article",
  other: "📌 Autre",
};

export default function SaveCard({ save }: SaveCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [fullContent, setFullContent] = useState<string | null>(null);
  const [loadingContent, setLoadingContent] = useState(false);

  const handleClick = async () => {
    if (save.status !== "ready") return;
    if (expanded) {
      setExpanded(false);
      return;
    }
    setExpanded(true);
    if (!fullContent) {
      setLoadingContent(true);
      try {
        await recordAccess(save.id);
        const full = await fetchSaveById(save.id);
        setFullContent(full.content ?? null);
      } catch {
        setFullContent("Impossible de charger le contenu.");
      } finally {
        setLoadingContent(false);
      }
    }
  };

  return (
    <div
      id={`save-card-${save.id}`}
      onClick={handleClick}
      className={`group relative bg-white/5 border rounded-xl p-5 transition-all duration-300 ${
        save.status === "ready"
          ? "border-white/10 hover:border-violet-500/40 hover:bg-white/8 cursor-pointer"
          : "border-white/5 cursor-default"
      }`}
    >
      {/* Status badge */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          {save.status === "processing" && (
            <div className="flex items-center gap-2 text-amber-400">
              <span className="animate-spin w-4 h-4 border-2 border-amber-400/30 border-t-amber-400 rounded-full inline-block flex-shrink-0" />
              <span className="text-sm font-medium">Analyse en cours...</span>
            </div>
          )}
          {save.status === "failed" && (
            <div className="flex items-center gap-2 text-red-400">
              <span>❌</span>
              <span className="text-sm font-medium">Échec de l'analyse</span>
            </div>
          )}
          {save.status === "ready" && (
            <h3 className="text-white font-semibold text-sm leading-snug truncate group-hover:text-violet-300 transition-colors">
              ✅ {save.title ?? "Sans titre"}
            </h3>
          )}
        </div>

        {save.importance_score && (
          <span className="flex-shrink-0 text-xs font-bold text-violet-300 bg-violet-500/20 border border-violet-500/30 px-2 py-0.5 rounded-full">
            {save.importance_score}/10
          </span>
        )}
      </div>

      {save.status === "ready" && (
        <>
          {save.summary && (
            <p className="text-white/60 text-xs leading-relaxed mb-3 line-clamp-2">
              {save.summary}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {save.content_type && (
              <span className="text-xs text-white/50">
                {contentTypeLabels[save.content_type] ?? save.content_type}
              </span>
            )}
            {save.urgency && (
              <span
                className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
                  urgencyColors[save.urgency] ?? ""
                }`}
              >
                {save.urgency === "high"
                  ? "🔴 Urgent"
                  : save.urgency === "medium"
                  ? "🟡 Moyen"
                  : "🟢 Faible"}
              </span>
            )}
            {save.deadline && (
              <span className="text-xs text-white/40 bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
                ⏰ {new Date(save.deadline).toLocaleDateString("fr-FR")}
              </span>
            )}
          </div>

          {save.tags && save.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-3">
              {save.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {save.url && (
            <a
              href={save.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="mt-3 block text-xs text-violet-400 hover:text-violet-300 truncate transition-colors"
            >
              🔗 {save.url}
            </a>
          )}

          {/* Expanded content */}
          {expanded && (
            <div className="mt-4 pt-4 border-t border-white/10">
              {loadingContent ? (
                <div className="flex items-center gap-2 text-white/40 text-sm">
                  <span className="animate-spin w-3 h-3 border-2 border-white/20 border-t-white/60 rounded-full inline-block" />
                  Chargement du contenu...
                </div>
              ) : (
                <p className="text-white/50 text-xs leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap">
                  {fullContent}
                </p>
              )}
            </div>
          )}

          <p className="text-white/25 text-xs mt-3">
            {new Date(save.created_at).toLocaleDateString("fr-FR", {
              day: "numeric",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
            {save.access_count > 0 && ` · ${save.access_count} accès`}
          </p>
        </>
      )}

      {save.status === "processing" && save.url && (
        <p className="text-white/30 text-xs mt-2 truncate">{save.url}</p>
      )}
    </div>
  );
}
