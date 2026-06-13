import { useState } from "react";
import type { Save } from "../types";
import SaveForm from "../components/SaveForm";
import SavesList from "../components/SavesList";

export default function SavesPage() {
  const [newSave, setNewSave] = useState<Save | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Mes sauvegardes</h1>
        <p className="text-white/40 text-sm mt-1">
          Sauvegardez une URL, un PDF ou du texte — l'IA analyse et indexe automatiquement.
        </p>
      </div>
      <SaveForm onSaved={setNewSave} />
      <SavesList newSave={newSave} />
    </div>
  );
}
