import { describe, it, expect, vi, beforeEach } from "vitest";
import { requestUrl } from "obsidian";
import { UnmarkdownAPI } from "../src/api";
import { APIError } from "../src/types";

const mockRequestUrl = vi.mocked(requestUrl);

function createMockPlugin(settings: Record<string, unknown> = {}) {
  return {
    settings: {
      accessToken: "uat_test_access_token",
      refreshToken: "urt_test_refresh_token",
      tokenExpiresAt: Date.now() + 3600_000, // 1 hour from now
      scope: "documents:read documents:write convert publish usage",
      defaultDestination: "google-docs",
      defaultTemplate: "swiss",
      defaultVisibility: "link",
      cachedTier: "free",
      ...settings,
    },
    saveSettings: vi.fn(),
  } as unknown as InstanceType<typeof import("../src/main").default>;
}

describe("UnmarkdownAPI", () => {
  let api: UnmarkdownAPI;
  let plugin: ReturnType<typeof createMockPlugin>;

  beforeEach(() => {
    vi.clearAllMocks();
    plugin = createMockPlugin();
    api = new UnmarkdownAPI(plugin);
  });

  describe("convert", () => {
    it("sends correct request body for Google Docs", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 200,
        json: {
          html: "<p>Hello</p>",
          plain_text: "Hello",
          destination: "google-docs",
          template_id: "swiss",
          theme_mode: "light",
        },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      const result = await api.convert("# Hello", "google-docs");

      expect(mockRequestUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          url: "https://unmarkdown.com/api/v1/convert",
          method: "POST",
          body: JSON.stringify({
            markdown: "# Hello",
            destination: "google-docs",
            template_id: undefined,
            theme_mode: undefined,
          }),
        })
      );

      expect(result.html).toBe("<p>Hello</p>");
      expect(result.plain_text).toBe("Hello");
    });

    it("returns html and plain_text on 200", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 200,
        json: {
          html: "<b>test</b>",
          plain_text: "test",
          destination: "slack",
          template_id: "swiss",
          theme_mode: "light",
        },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      const result = await api.convert("**test**", "slack");
      expect(result.html).toBe("<b>test</b>");
      expect(result.plain_text).toBe("test");
    });

    it("throws APIError on 401", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 401,
        json: { error: { message: "Unauthorized", code: "unauthorized", status: 401 } },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      await expect(api.convert("test", "google-docs")).rejects.toThrow(
        APIError
      );
    });

    it("throws APIError on 500", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 500,
        json: { error: { message: "Server error", code: "internal_error", status: 500 } },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      await expect(api.convert("test", "google-docs")).rejects.toThrow(
        APIError
      );
    });

    it("sends Authorization header with uat_ token", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 200,
        json: { html: "", plain_text: "", destination: "", template_id: "", theme_mode: "" },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      await api.convert("test", "google-docs");

      expect(mockRequestUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: "Bearer uat_test_access_token",
          }),
        })
      );
    });

    it("includes X-Client header", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 200,
        json: { html: "", plain_text: "", destination: "", template_id: "", theme_mode: "" },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      await api.convert("test", "google-docs");

      expect(mockRequestUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          headers: expect.objectContaining({
            "X-Client": "obsidian-plugin/1.0.0",
          }),
        })
      );
    });

    it("throws APIError when not authenticated", async () => {
      const unauthPlugin = createMockPlugin({ accessToken: "" });
      const unauthApi = new UnmarkdownAPI(unauthPlugin);

      await expect(
        unauthApi.convert("test", "google-docs")
      ).rejects.toThrow(APIError);
    });

    it("retries on 429 rate limit", async () => {
      let callCount = 0;
      mockRequestUrl.mockImplementation(async () => {
        callCount++;
        if (callCount === 1) {
          return {
            status: 429,
            json: { error: { message: "Rate limited", code: "rate_limited", status: 429 } },
            headers: {},
            arrayBuffer: new ArrayBuffer(0),
            text: "",
          };
        }
        return {
          status: 200,
          json: { html: "", plain_text: "", destination: "", template_id: "", theme_mode: "" },
          headers: {},
          arrayBuffer: new ArrayBuffer(0),
          text: "",
        };
      });

      await api.convert("test", "google-docs");
      expect(callCount).toBe(2);
    }, 10000);
  });

  describe("createDocument", () => {
    it("sends title and content in request body", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 200,
        json: {
          id: "doc-123",
          title: "Test",
          template_id: "swiss",
          theme_mode: "light",
          is_published: false,
          slug: null,
          published_at: null,
          description: null,
          page_width: "standard",
          visibility: "link",
          word_count: 1,
          created_at: "2026-01-01",
          updated_at: "2026-01-01",
        },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      const result = await api.createDocument({
        title: "Test",
        content: "# Hello",
      });

      expect(mockRequestUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          url: "https://unmarkdown.com/api/v1/documents",
          method: "POST",
          body: JSON.stringify({ title: "Test", content: "# Hello" }),
        })
      );

      expect(result.id).toBe("doc-123");
    });

    it("throws on 403 quota_exceeded", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 403,
        json: { error: { message: "Document limit reached", code: "quota_exceeded", status: 403 } },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      await expect(
        api.createDocument({ title: "Test" })
      ).rejects.toThrow(APIError);
    });
  });

  describe("publishDocument", () => {
    it("sends slug and visibility in request body", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 200,
        json: {
          id: "doc-123",
          title: "Test",
          published_url: "https://unmarkdown.com/u/user/test",
          published_at: "2026-01-01",
          template_id: "swiss",
          word_count: 1,
          reading_time_minutes: 1,
        },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      const result = await api.publishDocument("doc-123", {
        slug: "my-slug",
        visibility: "link",
      });

      expect(mockRequestUrl).toHaveBeenCalledWith(
        expect.objectContaining({
          url: "https://unmarkdown.com/api/v1/documents/doc-123/publish",
          method: "POST",
        })
      );

      expect(result.published_url).toBe(
        "https://unmarkdown.com/u/user/test"
      );
    });

    it("throws on 409 slug conflict", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 409,
        json: { error: { message: "Slug taken", code: "conflict", status: 409 } },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      await expect(api.publishDocument("doc-123", { slug: "taken" })).rejects.toThrow(
        APIError
      );
      try {
        await api.publishDocument("doc-123", { slug: "taken" });
      } catch (err) {
        expect((err as APIError).status).toBe(409);
      }
    });
  });

  describe("getUsage", () => {
    it("returns usage stats on 200", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 200,
        json: {
          used: 42,
          limit: 1000,
          remaining: 958,
          month: "2026-02",
          resetDate: "2026-03-01",
          tier: "free",
        },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      const result = await api.getUsage();
      expect(result.used).toBe(42);
      expect(result.limit).toBe(1000);
      expect(result.tier).toBe("free");
    });
  });

  describe("error handling", () => {
    it("wraps non-200 responses in APIError", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 400,
        json: { error: { message: "Bad request", code: "bad_request", status: 400 } },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      try {
        await api.convert("test", "google-docs");
        expect.fail("Should have thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(APIError);
        expect((err as APIError).status).toBe(400);
        expect((err as APIError).message).toBe("Bad request");
      }
    });

    it("includes status code in APIError", async () => {
      mockRequestUrl.mockResolvedValue({
        status: 404,
        json: { error: { message: "Not found", code: "not_found", status: 404 } },
        headers: {},
        arrayBuffer: new ArrayBuffer(0),
        text: "",
      });

      try {
        await api.getDocument("nonexistent");
        expect.fail("Should have thrown");
      } catch (err) {
        expect((err as APIError).status).toBe(404);
      }
    });
  });

  describe("token expiry", () => {
    it("throws APIError when token is expired and no refresh token", async () => {
      const expiredPlugin = createMockPlugin({
        tokenExpiresAt: Date.now() - 1000,
        refreshToken: "",
      });
      const expiredApi = new UnmarkdownAPI(expiredPlugin);

      await expect(
        expiredApi.convert("test", "google-docs")
      ).rejects.toThrow(APIError);
    });
  });
});
