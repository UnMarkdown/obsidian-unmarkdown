/**
 * Unmarkdown API client.
 * Wraps all API calls via Obsidian's requestUrl() for CORS-free requests.
 * Auto-refreshes expired access tokens before each request.
 */

import { requestUrl } from "obsidian";
import type UnmarkdownPlugin from "./main";
import { refreshAccessToken } from "./auth";
import {
  API_BASE,
  APIError,
  type ConvertResponse,
  type CreateDocumentRequest,
  type DocumentResponse,
  type ListResponse,
  type PublishRequest,
  type PublishResponse,
  type TemplateResponse,
  type UpdateDocumentRequest,
  type UsageResponse,
} from "./types";

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

export class UnmarkdownAPI {
  private plugin: UnmarkdownPlugin;

  constructor(plugin: UnmarkdownPlugin) {
    this.plugin = plugin;
  }

  /**
   * Get a valid access token, refreshing if needed.
   * Throws APIError if not authenticated or refresh fails.
   */
  private async getAccessToken(): Promise<string> {
    if (!this.plugin.settings.accessToken) {
      throw new APIError(
        401,
        "Not connected. Open Settings > Unmarkdown to connect."
      );
    }

    // Check if token is expired (with 60s buffer)
    if (Date.now() >= this.plugin.settings.tokenExpiresAt - 60_000) {
      const refreshed = await refreshAccessToken(this.plugin);
      if (!refreshed) {
        throw new APIError(
          401,
          "Session expired. Reconnect in Settings > Unmarkdown."
        );
      }
    }

    return this.plugin.settings.accessToken;
  }

  private async headers(): Promise<Record<string, string>> {
    const token = await this.getAccessToken();
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "X-Client": "obsidian-plugin/1.0.0",
    };
  }

  /**
   * Make an API request with automatic retry on 429.
   */
  private async request(
    url: string,
    method: string,
    body?: string,
    retries = 0
  ): Promise<{ status: number; json: Record<string, unknown> }> {
    const hdrs = await this.headers();
    const response = await requestUrl({
      url,
      method,
      headers: hdrs,
      body,
      throw: false,
    });

    // Auto-retry on rate limit
    if (response.status === 429 && retries < MAX_RETRIES) {
      await sleep(RETRY_DELAY_MS);
      return this.request(url, method, body, retries + 1);
    }

    return { status: response.status, json: response.json as Record<string, unknown> };
  }

  private throwIfError(
    status: number,
    json: Record<string, unknown>
  ): void {
    if (status >= 200 && status < 300) return;

    const errObj = json?.error as Record<string, unknown> | undefined;
    const message =
      (errObj?.message as string) ||
      (json?.error_description as string) ||
      `Request failed with status ${status}`;

    throw new APIError(status, message);
  }

  // ---------------------------------------------------------------------------
  // Convert
  // ---------------------------------------------------------------------------

  async convert(
    markdown: string,
    destination: string,
    templateId?: string,
    themeMode?: string
  ): Promise<ConvertResponse> {
    const { status, json } = await this.request(
      `${API_BASE}/convert`,
      "POST",
      JSON.stringify({
        markdown,
        destination,
        template_id: templateId,
        theme_mode: themeMode,
      })
    );
    this.throwIfError(status, json);
    return json as unknown as ConvertResponse;
  }

  // ---------------------------------------------------------------------------
  // Documents
  // ---------------------------------------------------------------------------

  async createDocument(
    data: CreateDocumentRequest
  ): Promise<DocumentResponse> {
    const { status, json } = await this.request(
      `${API_BASE}/documents`,
      "POST",
      JSON.stringify(data)
    );
    this.throwIfError(status, json);
    return json as unknown as DocumentResponse;
  }

  async getDocument(id: string): Promise<DocumentResponse> {
    const { status, json } = await this.request(
      `${API_BASE}/documents/${id}`,
      "GET"
    );
    this.throwIfError(status, json);
    return json as unknown as DocumentResponse;
  }

  async updateDocument(
    id: string,
    data: UpdateDocumentRequest
  ): Promise<DocumentResponse> {
    const { status, json } = await this.request(
      `${API_BASE}/documents/${id}`,
      "PATCH",
      JSON.stringify(data)
    );
    this.throwIfError(status, json);
    return json as unknown as DocumentResponse;
  }

  async deleteDocument(id: string): Promise<void> {
    const { status, json } = await this.request(
      `${API_BASE}/documents/${id}`,
      "DELETE"
    );
    this.throwIfError(status, json);
  }

  async publishDocument(
    id: string,
    data?: PublishRequest
  ): Promise<PublishResponse> {
    const { status, json } = await this.request(
      `${API_BASE}/documents/${id}/publish`,
      "POST",
      data ? JSON.stringify(data) : undefined
    );
    this.throwIfError(status, json);
    return json as unknown as PublishResponse;
  }

  async unpublishDocument(id: string): Promise<void> {
    const { status, json } = await this.request(
      `${API_BASE}/documents/${id}/publish`,
      "DELETE"
    );
    this.throwIfError(status, json);
  }

  async listDocuments(
    limit?: number,
    cursor?: string
  ): Promise<ListResponse> {
    const params = new URLSearchParams();
    if (limit) params.set("limit", String(limit));
    if (cursor) params.set("cursor", cursor);
    const qs = params.toString();
    const url = `${API_BASE}/documents${qs ? `?${qs}` : ""}`;
    const { status, json } = await this.request(url, "GET");
    this.throwIfError(status, json);
    return json as unknown as ListResponse;
  }

  // ---------------------------------------------------------------------------
  // Templates
  // ---------------------------------------------------------------------------

  async listTemplates(): Promise<TemplateResponse[]> {
    const { status, json } = await this.request(
      `${API_BASE}/templates`,
      "GET"
    );
    this.throwIfError(status, json);
    // API returns { data: [...], total: N }
    const data = json.data;
    if (Array.isArray(data)) {
      return data as TemplateResponse[];
    }
    return [];
  }

  // ---------------------------------------------------------------------------
  // Usage
  // ---------------------------------------------------------------------------

  async getUsage(): Promise<UsageResponse> {
    const { status, json } = await this.request(
      `${API_BASE}/usage`,
      "GET"
    );
    this.throwIfError(status, json);
    return json as unknown as UsageResponse;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => activeWindow.setTimeout(resolve, ms));
}
