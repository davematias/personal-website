import { describe, expect, it, vi } from "vitest";

import { checkProvisionlessApi, runCheckApiCli } from "./check-api.ts";

describe("checkProvisionlessApi", () => {
  it("passes when /health returns 200 with status ok", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ status: "ok" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    const result = await checkProvisionlessApi(
      "https://api.example.com/",
      fetchImpl as typeof fetch,
    );

    expect(result).toEqual({ ok: true, status: 200 });
    expect(fetchImpl).toHaveBeenCalledWith("https://api.example.com/health");
  });

  it("fails clearly on non-200 responses, invalid JSON, and network errors", async () => {
    expect(
      await checkProvisionlessApi(
        "https://api.example.com",
        async () => new Response("nope", { status: 503 }),
      ),
    ).toEqual({
      ok: false,
      status: 503,
      detail: "expected 200 from https://api.example.com/health",
    });

    const invalidJson = await checkProvisionlessApi(
      "https://api.example.com",
      async () => new Response("not json", { status: 200 }),
    );
    expect(invalidJson.ok).toBe(false);
    expect(invalidJson.detail).toContain("did not return JSON");

    const unexpectedBody = await checkProvisionlessApi(
      "https://api.example.com",
      async () => new Response(JSON.stringify({ status: "degraded" }), { status: 200 }),
    );
    expect(unexpectedBody.ok).toBe(false);

    const networkError = await checkProvisionlessApi("https://api.example.com", async () => {
      throw new Error("connect ECONNREFUSED");
    });
    expect(networkError).toEqual({ ok: false, detail: "connect ECONNREFUSED" });
  });
});

describe("runCheckApiCli", () => {
  it("uses --url or PROVISIONLESS_API_URL and reports the result", async () => {
    const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    const fetchImpl = async () => new Response(JSON.stringify({ status: "ok" }), { status: 200 });
    try {
      const okCode = await runCheckApiCli(
        [],
        { PROVISIONLESS_API_URL: "https://api.example.com" },
        fetchImpl as typeof fetch,
      );
      expect(okCode).toBe(0);
      expect(stdout).toHaveBeenCalledWith("[api] https://api.example.com is healthy (HTTP 200)\n");

      const missingConfig = await runCheckApiCli([], {}, fetchImpl as typeof fetch);
      expect(missingConfig).toBe(1);
      expect(stderr).toHaveBeenCalledWith(
        expect.stringContaining("PROVISIONLESS_API_URL is not configured"),
      );
    } finally {
      stdout.mockRestore();
      stderr.mockRestore();
    }
  });

  it("verifies authenticated access with --auth using the API credentials", async () => {
    const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    const user = {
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
    const fetchImpl = async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith("/health")) {
        return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
      }
      if (url.endsWith("/auth/login")) {
        const headers = new Headers({ "content-type": "application/json" });
        headers.append("set-cookie", "provisionless_session=session-1; Path=/; HttpOnly");
        return new Response(JSON.stringify({ user }), { status: 200, headers });
      }
      if (url.endsWith("/auth/me")) {
        return new Response(JSON.stringify({ user }), { status: 200 });
      }
      return new Response("Not found", { status: 404 });
    };
    try {
      const code = await runCheckApiCli(
        ["--url", "https://api.example.com", "--auth"],
        {
          PROVISIONLESS_API_USERNAME: "website-reader",
          PROVISIONLESS_API_PASSWORD: "secret",
        },
        fetchImpl as typeof fetch,
      );
      expect(code).toBe(0);
      expect(stdout).toHaveBeenCalledWith("[api] https://api.example.com is healthy (HTTP 200)\n");
      expect(stdout).toHaveBeenCalledWith(
        "[api] authenticated as website-reader at https://api.example.com (session verified)\n",
      );

      const missingCredentials = await runCheckApiCli(
        ["--url", "https://api.example.com", "--auth"],
        {},
        fetchImpl as typeof fetch,
      );
      expect(missingCredentials).toBe(1);
      expect(stderr).toHaveBeenCalledWith(
        expect.stringContaining("configuration: Provisionless API credentials are not configured"),
      );
    } finally {
      stdout.mockRestore();
      stderr.mockRestore();
    }
  });
});
