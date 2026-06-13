import { useState } from "react";
import { saveUrl, savePdf, saveText } from "../services/api";
import type { Save } from "../types";

interface SaveFormProps {
  onSaved: (save: Save) => void;
}

type Mode = "url" | "pdf" | "text";

export default function SaveForm({ onSaved }: SaveFormProps) {
  const [mode, setMode] = useState<Mode>("url");
  const [urlValue, setUrlValue] = useState("");
  const [textValue, setTextValue] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      let result: { success: boolean; save: Save };
      if (mode === "url") {
        if (!urlValue.trim()) throw new Error("Veuillez entrer une URL.");
        result = await saveUrl(urlValue.trim());
      } else if (mode === "pdf") {
        if (!file) throw new Error("Veuillez sélectionner un fichier PDF.");
        result = await savePdf(file);
      } else {
        if (!textValue.trim()) throw new Error("Veuillez entrer du texte.");
        result = await saveText(textValue.trim());
      }
      onSaved(result.save);
      setUrlValue("");
      setTextValue("");
      setFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 shadow-xl">
      <h2 className="text-xl font-semibold text-white mb-4">Nouvelle sauvegarde</h2>

      {/* Mode tabs */}
      <div className="flex gap-2 mb-5">
        {(["url", "pdf", "text"] as Mode[]).map((m) => (
          <button
            key={m}
            id={`save-mode-${m}`}
            onClick={() => setMode(m)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
              mode === m
                ? "bg-violet-600 text-white shadow-lg shadow-violet-500/30"
                : "bg-white/10 text-white/60 hover:bg-white/20 hover:text-white"
            }`}
          >
            {m === "url" ? "🔗 URL" : m === "pdf" ? "📄 PDF" : "📝 Texte"}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "url" && (
          <input
            id="save-url-input"
            type="url"
            value={urlValue}
            onChange={(e) => setUrlValue(e.target.value)}
            placeholder="https://example.com/article"
            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
          />
        )}

        {mode === "pdf" && (
          <label
            htmlFor="save-pdf-input"
            className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-white/20 rounded-xl cursor-pointer hover:border-violet-500 transition-colors"
          >
            <span className="text-3xl mb-2">📄</span>
            <span className="text-white/60 text-sm">
              {file ? file.name : "Cliquez pour sélectionner un PDF"}
            </span>
            <input
              id="save-pdf-input"
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
        )}

        {mode === "text" && (
          <textarea
            id="save-text-input"
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            placeholder="Collez votre texte ici (minimum 50 caractères)..."
            rows={5}
            className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-violet-500 transition resize-none"
          />
        )}

        {error && (
          <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          id="save-submit-btn"
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-violet-500/25"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full inline-block" />
              Envoi en cours...
            </span>
          ) : (
            "Sauvegarder"
          )}
        </button>
      </form>
    </div>
  );
}
