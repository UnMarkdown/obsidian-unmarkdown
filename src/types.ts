// ---------------------------------------------------------------------------
// Plugin settings
// ---------------------------------------------------------------------------

export interface UnmarkdownSettings {
  // OAuth tokens (stored in data.json)
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: number; // Unix timestamp in ms
  scope: string;
  pendingOAuthVerifier: string; // Temporary, cleared after callback
  pendingOAuthState: string; // Temporary, cleared after callback
  // Account info (cached from GET /usage)
  cachedEmail: string;
  cachedTier: "free" | "pro" | "";
  cachedUsage: number;
  cachedLimit: number;
  lastUsageFetch: number; // timestamp
  // User preferences
  defaultDestination: string;
  defaultTemplate: string;
  defaultVisibility: "link" | "public";
  showRibbonIcon: boolean;
  showStatusBar: boolean;
  notificationLevel: "always" | "errors" | "never";
}

export const DEFAULT_SETTINGS: UnmarkdownSettings = {
  accessToken: "",
  refreshToken: "",
  tokenExpiresAt: 0,
  scope: "",
  pendingOAuthVerifier: "",
  pendingOAuthState: "",
  cachedEmail: "",
  cachedTier: "",
  cachedUsage: 0,
  cachedLimit: 0,
  lastUsageFetch: 0,
  defaultDestination: "google-docs",
  defaultTemplate: "swiss",
  defaultVisibility: "link",
  showRibbonIcon: true,
  showStatusBar: true,
  notificationLevel: "always",
};

// ---------------------------------------------------------------------------
// OAuth constants
// ---------------------------------------------------------------------------

export const OBSIDIAN_CLIENT_ID = "client_obsidian_unmarkdown";
export const OBSIDIAN_CLIENT_SECRET = "obsidian_unmarkdown_pkce_public_client_2026";
export const OAUTH_REDIRECT_URI = "obsidian://unmarkdown-auth";
export const OAUTH_SCOPE = "documents:read documents:write convert publish usage";

// ---------------------------------------------------------------------------
// API types
// ---------------------------------------------------------------------------

export const API_BASE = "https://unmarkdown.com/api/v1";

export interface ConvertResponse {
  html: string;
  plain_text: string;
  destination: string;
  template_id: string;
  theme_mode: string;
}

export interface CreateDocumentRequest {
  title?: string;
  content?: string;
  template_id?: string;
  theme_mode?: string;
}

export interface UpdateDocumentRequest {
  title?: string;
  content?: string;
  template_id?: string;
  theme_mode?: string;
  description?: string;
  page_width?: string;
}

export interface PublishRequest {
  slug?: string;
  description?: string;
  hide_badge?: boolean;
  visibility?: "link" | "public" | "specific";
  page_width?: string;
}

export interface DocumentResponse {
  id: string;
  title: string;
  content?: string;
  template_id: string;
  theme_mode: string;
  is_published: boolean;
  slug: string | null;
  published_at: string | null;
  description: string | null;
  page_width: string;
  visibility: string;
  word_count: number;
  created_at: string;
  updated_at: string;
}

export interface PublishResponse {
  id: string;
  title: string;
  published_url: string;
  published_at: string;
  template_id: string;
  word_count: number;
  reading_time_minutes: number;
}

export interface ListResponse {
  data: DocumentResponse[];
  has_more: boolean;
  next_cursor: string | null;
}

export interface TemplateResponse {
  id: string;
  name: string;
  category: string;
  is_pro: boolean;
}

export interface UsageResponse {
  used: number;
  limit: number;
  remaining: number;
  month: string;
  resetDate: string;
  tier: "free" | "pro";
  email?: string;
}

// ---------------------------------------------------------------------------
// API errors
// ---------------------------------------------------------------------------

export class APIError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "APIError";
  }
}

// ---------------------------------------------------------------------------
// Destination definitions
// ---------------------------------------------------------------------------

export interface Destination {
  id: string;
  name: string;
  icon: string;
}

export const DESTINATIONS: Destination[] = [
  { id: "google-docs", name: "Copy for Google Docs", icon: "file-text" },
  { id: "word", name: "Copy for Word", icon: "file-text" },
  { id: "slack", name: "Copy for Slack", icon: "hash" },
  { id: "onenote", name: "Copy for OneNote", icon: "book-open" },
  { id: "email", name: "Copy for Email", icon: "mail" },
  { id: "plain-text", name: "Copy as Plain Text", icon: "type" },
];

export const DESTINATION_LABELS: Record<string, string> = {
  "google-docs": "Google Docs",
  word: "Word",
  slack: "Slack",
  onenote: "OneNote",
  email: "Email",
  "plain-text": "Plain Text",
};
