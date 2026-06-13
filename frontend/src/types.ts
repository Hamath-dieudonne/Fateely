export type SaveStatus = "processing" | "ready" | "failed";
export type SourceType = "url" | "pdf" | "text";
export type ContentType = "job_offer" | "program" | "article" | "other";
export type Urgency = "high" | "medium" | "low";

export interface Save {
  id: string;
  user_id: string;
  url?: string;
  source_type: SourceType;
  status: SaveStatus;
  title?: string;
  summary?: string;
  tags?: string[];
  content_type?: ContentType;
  deadline?: string;
  urgency?: Urgency;
  importance_score?: number;
  access_count: number;
  last_accessed_at?: string;
  created_at: string;
  // Présent uniquement via GET /saves/{id}
  content?: string;
}

export interface ChatSource {
  title: string;
  url?: string;
  similarity?: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: ChatSource[];
}
