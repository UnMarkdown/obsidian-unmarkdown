/**
 * OAuth 2.1 + PKCE authentication flow.
 * Handles authorization, token exchange, and token refresh.
 */

import { Notice, requestUrl } from "obsidian";
import type UnmarkdownPlugin from "./main";
import { generatePKCE, generateState } from "./utils/pkce";
import {
  OBSIDIAN_CLIENT_ID,
  OBSIDIAN_CLIENT_SECRET,
  OAUTH_REDIRECT_URI,
  OAUTH_SCOPE,
} from "./types";

const TOKEN_ENDPOINT = "https://unmarkdown.com/api/oauth/token";
const AUTHORIZE_ENDPOINT = "https://unmarkdown.com/api/oauth/authorize";

interface TokenSuccessResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  scope?: string;
}

interface TokenErrorResponse {
  error_description?: string;
}

/**
 * Start the OAuth authorization flow.
 * Generates PKCE pair, stores state, and opens browser to consent screen.
 */
export async function startOAuthFlow(
  plugin: UnmarkdownPlugin
): Promise<void> {
  const { verifier, challenge } = await generatePKCE();
  const state = generateState();

  // Store verifier + state for callback validation
  plugin.settings.pendingOAuthVerifier = verifier;
  plugin.settings.pendingOAuthState = state;
  await plugin.saveSettings();

  const params = new URLSearchParams({
    response_type: "code",
    client_id: OBSIDIAN_CLIENT_ID,
    redirect_uri: OAUTH_REDIRECT_URI,
    code_challenge: challenge,
    code_challenge_method: "S256",
    scope: OAUTH_SCOPE,
    state,
  });

  window.open(`${AUTHORIZE_ENDPOINT}?${params}`);
}

/**
 * Handle the OAuth callback from obsidian://unmarkdown-auth.
 * Verifies state, exchanges code for tokens, stores tokens.
 */
export async function handleOAuthCallback(
  plugin: UnmarkdownPlugin,
  params: Record<string, string>
): Promise<void> {
  const { code, state, error, error_description } = params;

  if (error) {
    new Notice(`Authorization denied: ${error_description || error}`);
    clearPendingOAuth(plugin);
    return;
  }

  if (!code) {
    new Notice("Authorization failed: no authorization code received.");
    clearPendingOAuth(plugin);
    return;
  }

  // Verify state matches
  if (state !== plugin.settings.pendingOAuthState) {
    new Notice("Authorization failed: state mismatch. Try again.");
    clearPendingOAuth(plugin);
    return;
  }

  try {
    const response = await requestUrl({
      url: TOKEN_ENDPOINT,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "authorization_code",
        code,
        code_verifier: plugin.settings.pendingOAuthVerifier,
        redirect_uri: OAUTH_REDIRECT_URI,
        client_id: OBSIDIAN_CLIENT_ID,
        client_secret: OBSIDIAN_CLIENT_SECRET,
      }),
      throw: false,
    });

    if (response.status !== 200) {
      const errJson = response.json as TokenErrorResponse;
      const errMsg = errJson?.error_description || "Token exchange failed";
      new Notice(`Authorization failed: ${errMsg}`);
      clearPendingOAuth(plugin);
      return;
    }

    const { access_token, refresh_token, expires_in, scope } =
      response.json as TokenSuccessResponse;

    // Store tokens
    plugin.settings.accessToken = access_token;
    plugin.settings.refreshToken = refresh_token;
    plugin.settings.tokenExpiresAt = Date.now() + expires_in * 1000;
    plugin.settings.scope = scope ?? "";
    plugin.settings.pendingOAuthVerifier = "";
    plugin.settings.pendingOAuthState = "";
    await plugin.saveSettings();

    // Fetch account info
    await plugin.refreshAccountInfo();

    new Notice("Connected to Unmarkdown!");
  } catch {
    new Notice(
      "Authorization failed: could not connect to Unmarkdown. Check your internet connection."
    );
    clearPendingOAuth(plugin);
  }
}

/**
 * Refresh the access token using the refresh token.
 * Returns true on success, false if refresh fails (need re-auth).
 */
export async function refreshAccessToken(
  plugin: UnmarkdownPlugin
): Promise<boolean> {
  if (!plugin.settings.refreshToken) return false;

  try {
    const response = await requestUrl({
      url: TOKEN_ENDPOINT,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        grant_type: "refresh_token",
        refresh_token: plugin.settings.refreshToken,
        client_id: OBSIDIAN_CLIENT_ID,
        client_secret: OBSIDIAN_CLIENT_SECRET,
      }),
      throw: false,
    });

    if (response.status !== 200) {
      // Refresh token expired or revoked
      plugin.settings.accessToken = "";
      plugin.settings.refreshToken = "";
      plugin.settings.tokenExpiresAt = 0;
      await plugin.saveSettings();
      return false;
    }

    const { access_token, refresh_token, expires_in } =
      response.json as TokenSuccessResponse;
    plugin.settings.accessToken = access_token;
    plugin.settings.refreshToken = refresh_token;
    plugin.settings.tokenExpiresAt = Date.now() + expires_in * 1000;
    await plugin.saveSettings();
    return true;
  } catch {
    return false;
  }
}

/**
 * Disconnect: clear all OAuth tokens from settings.
 */
export async function disconnectAccount(
  plugin: UnmarkdownPlugin
): Promise<void> {
  plugin.settings.accessToken = "";
  plugin.settings.refreshToken = "";
  plugin.settings.tokenExpiresAt = 0;
  plugin.settings.scope = "";
  plugin.settings.cachedEmail = "";
  plugin.settings.cachedTier = "";
  plugin.settings.cachedUsage = 0;
  plugin.settings.cachedLimit = 0;
  plugin.settings.lastUsageFetch = 0;
  await plugin.saveSettings();
  new Notice("Disconnected from Unmarkdown.");
}

function clearPendingOAuth(plugin: UnmarkdownPlugin): void {
  plugin.settings.pendingOAuthVerifier = "";
  plugin.settings.pendingOAuthState = "";
  void plugin.saveSettings();
}
