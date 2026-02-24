/**
 * PKCE (Proof Key for Code Exchange) utilities using Web Crypto.
 * Works on both desktop and mobile (no Node.js crypto dependency).
 */

function base64UrlEncode(buffer: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < buffer.length; i++) {
    binary += String.fromCharCode(buffer[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Generate a PKCE code_verifier and code_challenge pair.
 * Uses crypto.getRandomValues for randomness and crypto.subtle.digest for SHA-256.
 */
export async function generatePKCE(): Promise<{
  verifier: string;
  challenge: string;
}> {
  const buffer = new Uint8Array(32);
  crypto.getRandomValues(buffer);
  const verifier = base64UrlEncode(buffer);

  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier)
  );
  const challenge = base64UrlEncode(new Uint8Array(hash));

  return { verifier, challenge };
}

/**
 * Generate a random state parameter for OAuth CSRF protection.
 */
export function generateState(): string {
  const buffer = new Uint8Array(16);
  crypto.getRandomValues(buffer);
  return base64UrlEncode(buffer);
}
