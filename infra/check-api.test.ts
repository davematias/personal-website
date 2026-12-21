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
});
