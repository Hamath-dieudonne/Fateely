export interface Save {
  id: string;
  user_id: string;
  url?: string;
  source_type: "url" | "pdf" | "text";
  status: "processing" | "ready" | "failed";
  title?: string;
  content?: string;
  excerpt?: string;
  summary?: string;
  tags?: string[];
  content_type?: "job_offer" | "program" | "article" | "other";
  deadline?: string;
  urgency?: "high" | "medium" | "low";
  importance_score?: number;
  access_count: number;
  last_accessed_at?: string;
  created_at: string;
}

export interface ChatSource {
  title: string;
  url?: string;
  similarity?: number;
}

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function handleResponse<T>(resPromise: Promise<Response>): Promise<T> {
  const res = await resPromise;
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { detail?: string }).detail || "Erreur inattendue.");
  }
  return res.json() as Promise<T>;
}

export const saveUrl = (url: string): Promise<{ success: boolean; save: Save }> =>
  handleResponse(
    fetch(`${BASE_URL}/save/url`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    })
  );

export const savePdf = (file: File): Promise<{ success: boolean; save: Save }> => {
  const form = new FormData();
  form.append("file", file);
  return handleResponse(fetch(`${BASE_URL}/save/pdf`, { method: "POST", body: form }));
};

export const saveText = (text: string): Promise<{ success: boolean; save: Save }> =>
  handleResponse(
    fetch(`${BASE_URL}/save/text`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    })
  );

export const fetchSaves = (): Promise<Save[]> =>
  handleResponse(fetch(`${BASE_URL}/saves`));

export const fetchSaveById = (id: string): Promise<Save> =>
  handleResponse(fetch(`${BASE_URL}/saves/${id}`));

export const sendChat = (
  question: string
): Promise<{ answer: string; sources: ChatSource[] }> =>
  handleResponse(
    fetch(`${BASE_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    })
  );

export const recordAccess = (saveId: string): Promise<{ success: boolean }> =>
  handleResponse(
    fetch(`${BASE_URL}/saves/${saveId}/access`, { method: "POST" })
  );
