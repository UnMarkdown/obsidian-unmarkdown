import { describe, it, expect } from "vitest";
import { generatePKCE, generateState } from "../src/utils/pkce";

describe("PKCE", () => {
  describe("generatePKCE", () => {
    it("generates a verifier and challenge", async () => {
      const { verifier, challenge } = await generatePKCE();
      expect(verifier).toBeTruthy();
      expect(challenge).toBeTruthy();
      expect(verifier).not.toBe(challenge);
    });

    it("generates base64url-safe strings", async () => {
      const { verifier, challenge } = await generatePKCE();
      // No +, /, or = characters
      expect(verifier).not.toMatch(/[+/=]/);
      expect(challenge).not.toMatch(/[+/=]/);
    });

    it("generates unique values each time", async () => {
      const a = await generatePKCE();
      const b = await generatePKCE();
      expect(a.verifier).not.toBe(b.verifier);
      expect(a.challenge).not.toBe(b.challenge);
    });

    it("verifier is at least 32 characters", async () => {
      const { verifier } = await generatePKCE();
      expect(verifier.length).toBeGreaterThanOrEqual(32);
    });

    it("challenge is the SHA-256 hash of the verifier", async () => {
      const { verifier, challenge } = await generatePKCE();
      // Re-derive the challenge
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(verifier)
      );
      const expected = btoa(String.fromCharCode(...new Uint8Array(hash)))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
      expect(challenge).toBe(expected);
    });
  });

  describe("generateState", () => {
    it("generates a non-empty string", () => {
      const state = generateState();
      expect(state).toBeTruthy();
      expect(state.length).toBeGreaterThan(0);
    });

    it("generates base64url-safe strings", () => {
      const state = generateState();
      expect(state).not.toMatch(/[+/=]/);
    });

    it("generates unique values each time", () => {
      const a = generateState();
      const b = generateState();
      expect(a).not.toBe(b);
    });
  });
});
