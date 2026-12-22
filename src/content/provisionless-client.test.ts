import { describe, expect, it, vi } from "vitest";

import {
  ProvisionlessApiError,
  createProvisionlessClient,
  provisionlessCredentials,
  requireProvisionlessCredentials,
} from "./provisionless-client.ts";

const BASE_URL = "https://api.example.com";
const USER = {
  id: "user-1",
  username: "website-reader",
  email: "reader@example.com",
  firstName: "Website",
  lastName: "Reader",
  isAdmin: false,
  enabled: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
const ENTRY = {
  id: "entry-1",
  type: "profile",
  values: { name: "David Matias" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
const CONTENT_TYPE = {
  slug: "profile",
  name: "Profile",
  fields: [{ name: "name", type: "string" as const, required: true }],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function jsonResponse(data: unknown, options: { status?: number; cookie?: string } = {}): Response {
  const headers = new Headers({ "content-type": "application/json" });
  if (options.cookie) {
    headers.append("set-cookie", options.cookie);
  }
  return new Response(JSON.stringify(data), { status: options.status ?? 200, headers });
}

function envWith(extra: Record<string, string | undefined> = {}) {
  return {
    PROVISIONLESS_API_URL: BASE_URL,
    PROVISIONLESS_API_USERNAME: "website-reader",
    PROVISIONLESS_API_PASSWORD: "secret-password",
    ...extra,
  };
}

async function jsonBody(request: Request): Promise<unknown> {
  return (await request.json()) as unknown;
}

describe("credential configuration", () => {
  it("reads trimmed username and raw password only when both are set", () => {
    expect(
      provisionlessCredentials({
        PROVISIONLESS_API_USERNAME: " reader ",
        PROVISIONLESS_API_PASSWORD: " pass ",
      }),
    ).toEqual({ username: "reader", password: " pass " });
    expect(provisionlessCredentials({})).toBeUndefined();
    expect(() =>
      provisionlessCredentials({
        PROVISIONLESS_API_USERNAME: "reader",
      }),
    ).toThrow(ProvisionlessApiError);
    expect(() =>
      provisionlessCredentials({
        PROVISIONLESS_API_USERNAME: "reader",
        PROVISIONLESS_API_PASSWORD: " ",
      }),
    ).toThrow(ProvisionlessApiError);
    expect(() => requireProvisionlessCredentials({})).toThrow(/not configured/);
  });

  it("maps missing configuration to typed configuration errors", () => {
    try {
      createProvisionlessClient({ env: {} });
      throw new Error("expected configuration error");
    } catch (error) {
      expect(error).toBeInstanceOf(ProvisionlessApiError);
      expect((error as ProvisionlessApiError).code).toBe("configuration");
    }

    try {
      createProvisionlessClient({
        env: { PROVISIONLESS_API_URL: BASE_URL, PROVISIONLESS_API_USERNAME: "reader" },
      });
      throw new Error("expected configuration error");
    } catch (error) {
      expect((error as ProvisionlessApiError).code).toBe("configuration");
    }
  });
});

describe("ProvisionlessSessionClient", () => {
  it("logs in, captures the session cookie, and reads typed content entries with it", async () => {
    const requests: Array<{ method: string; url: string; cookie: string | null; body?: unknown }> =
      [];
    const fetchImpl = vi.fn(async (request: Request) => {
      requests.push({
        method: request.method,
        url: request.url,
        cookie: request.headers.get("cookie"),
      });
      if (request.url === `${BASE_URL}/auth/login`) {
        requests[0]!.body = await jsonBody(request);
        return jsonResponse(
          { user: USER },
          { cookie: "provisionless_session=session-1; Path=/; HttpOnly; SameSite=Lax" },
        );
      }
      if (request.url === `${BASE_URL}/content/profile`) {
        return jsonResponse({ entries: [ENTRY] });
      }
      if (request.url === `${BASE_URL}/content/profile/entry-1`) {
        return jsonResponse({ entry: ENTRY });
      }
      if (request.url === `${BASE_URL}/content-types`) {
        return jsonResponse({ contentTypes: [CONTENT_TYPE] });
      }
      if (request.url === `${BASE_URL}/auth/me`) {
        return jsonResponse({ user: USER });
      }
      return jsonResponse({ error: "Not found" }, { status: 404 });
    });

    const client = createProvisionlessClient({ env: envWith(), fetchImpl });

    await expect(client.getContentEntries("profile")).resolves.toEqual([ENTRY]);
    expect(requests).toEqual([
      {
        method: "POST",
        url: `${BASE_URL}/auth/login`,
        cookie: null,
        body: { username: "website-reader", password: "secret-password" },
      },
      {
        method: "GET",
        url: `${BASE_URL}/content/profile`,
        cookie: "provisionless_session=session-1",
      },
    ]);

    await expect(client.getContentEntries("profile")).resolves.toEqual([ENTRY]);
    await expect(client.getContentEntry("profile", "entry-1")).resolves.toEqual(ENTRY);
    await expect(client.getContentTypes()).resolves.toEqual([CONTENT_TYPE]);
    await expect(client.getCurrentUser()).resolves.toEqual(USER);
    expect(client.hasSession()).toBe(true);
    expect(
      requests.slice(2).every((request) => request.cookie === "provisionless_session=session-1"),
    ).toBe(true);
  });

  it("re-authenticates once on 401 and retries with the new session cookie", async () => {
    const cookiesByPath: string[] = [];
    let loginCount = 0;
    let contentCount = 0;
    const fetchImpl = async (request: Request) => {
      if (request.url === `${BASE_URL}/auth/login`) {
        loginCount += 1;
        return jsonResponse(
          { user: USER },
          { cookie: `provisionless_session=session-${loginCount}; Path=/; HttpOnly` },
        );
      }
      if (request.url === `${BASE_URL}/content/profile`) {
        contentCount += 1;
        cookiesByPath.push(request.headers.get("cookie") ?? "");
        if (contentCount === 1) {
          return jsonResponse({ error: "Unauthorized" }, { status: 401 });
        }
        return jsonResponse({ entries: [ENTRY] });
      }
      return jsonResponse({ error: "Not found" }, { status: 404 });
    };

    const client = createProvisionlessClient({ env: envWith(), fetchImpl });
    await expect(client.getContentEntries("profile")).resolves.toEqual([ENTRY]);

    expect(loginCount).toBe(2);
    expect(contentCount).toBe(2);
    expect(cookiesByPath).toEqual([
      "provisionless_session=session-1",
      "provisionless_session=session-2",
    ]);
  });

  it("does not loop when the retried request is also unauthorized", async () => {
    let loginCount = 0;
    const fetchImpl = async (request: Request) => {
      if (request.url === `${BASE_URL}/auth/login`) {
        loginCount += 1;
        return jsonResponse(
          { user: USER },
          { cookie: `provisionless_session=session-${loginCount}; Path=/` },
        );
      }
      return jsonResponse({ error: "Unauthorized" }, { status: 401 });
    };
    const client = createProvisionlessClient({ env: envWith(), fetchImpl });
    await expect(client.getContentEntries("profile")).rejects.toMatchObject({
      code: "unauthorized",
      status: 401,
    });
    expect(loginCount).toBe(2);
  });

  it("maps login failures and missing session cookies to typed errors", async () => {
    const invalidCredentials = createProvisionlessClient({
      env: envWith(),
      fetchImpl: async () =>
        jsonResponse({ error: "Invalid username or password" }, { status: 401 }),
    });
    await expect(invalidCredentials.login()).rejects.toMatchObject({
      code: "unauthorized",
      status: 401,
      message: expect.stringContaining("Invalid username or password"),
    });

    const missingCookie = createProvisionlessClient({
      env: envWith(),
      fetchImpl: async () => jsonResponse({ user: USER }),
    });
    await expect(missingCookie.login()).rejects.toMatchObject({
      code: "malformed",
      message: expect.stringContaining("session cookie"),
    });
  });

  it("maps non-2xx and malformed content responses to typed errors", async () => {
    const serverError = createProvisionlessClient({
      env: envWith(),
      fetchImpl: async (request) => {
        if (request.url.endsWith("/auth/login")) {
          return jsonResponse({ user: USER }, { cookie: "provisionless_session=s; Path=/" });
        }
        return jsonResponse({ error: "Server exploded" }, { status: 500 });
      },
    });
    await expect(serverError.getContentEntries("profile")).rejects.toMatchObject({
      code: "http",
      status: 500,
      message: expect.stringContaining("Server exploded"),
    });

    const malformed = createProvisionlessClient({
      env: envWith(),
      fetchImpl: async (request) => {
        if (request.url.endsWith("/auth/login")) {
          return jsonResponse({ user: USER }, { cookie: "provisionless_session=s; Path=/" });
        }
        return jsonResponse({ entries: "not-an-array" });
      },
    });
    await expect(malformed.getContentEntries("profile")).rejects.toMatchObject({
      code: "malformed",
    });
  });

  it("maps timeout and network failures to typed errors without exposing credentials", async () => {
    const timeoutClient = createProvisionlessClient({
      env: envWith(),
      fetchImpl: async () => {
        throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
      },
    });
    await expect(timeoutClient.login()).rejects.toMatchObject({ code: "timeout" });

    const networkClient = createProvisionlessClient({
      env: envWith(),
      fetchImpl: async () => {
        throw new Error("connect ECONNREFUSED");
      },
    });
    await expect(networkClient.login()).rejects.toMatchObject({ code: "network" });
    try {
      await networkClient.login();
    } catch (error) {
      expect(String(error)).not.toContain("secret-password");
      expect(JSON.stringify(error)).not.toContain("secret-password");
    }
  });
});
