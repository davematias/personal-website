import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { parseDeployArgs } from "./config.ts";
import { deployWebsite, readOpenNextOutput, zipDirectory } from "./deploy.ts";
import { runVerifyCli, resolveVerifyTargets } from "./verify-cli.ts";

const sampleOutput = {
  origins: {
    s3: { copy: [] },
    default: { bundle: ".open-next/server-functions/default", handler: "index.handler" },
    imageOptimizer: { bundle: ".open-next/image-optimization-function", handler: "index.handler" },
  },
  additionalProps: {
    revalidationFunction: { bundle: ".open-next/revalidation-function", handler: "index.handler" },
  },
  behaviors: [
    { pattern: "_next/image*", origin: "imageOptimizer" },
    { pattern: "_next/*", origin: "s3" },
    { pattern: "*", origin: "default" },
  ],
};

describe("resolveVerifyTargets", () => {
  it("derives the canonical URL and alternate host from the domain config", () => {
    expect(
      resolveVerifyTargets({
        domain: "example.com",
        canonicalHost: "example.com",
        waitSeconds: 0,
      }),
    ).toEqual({
      canonicalUrl: "https://example.com",
      alternateUrl: "https://www.example.com",
    });
  });

  it("supports explicit URLs for local checks without an alternate host", () => {
    expect(resolveVerifyTargets({ url: "http://localhost:3000/", waitSeconds: 0 })).toEqual({
      canonicalUrl: "http://localhost:3000",
    });
  });

  it("requires a target", () => {
    expect(() => resolveVerifyTargets({ waitSeconds: 0 })).toThrow(/Provide --canonical-host/);
  });
});

describe("runVerifyCli", () => {
  it("prints check results and returns non-zero when checks fail", async () => {
    const stdout = vi.spyOn(process.stdout, "write").mockImplementation(() => true);
    const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
    try {
      const code = await runVerifyCli(
        ["--canonical-host", "example.com"],
        {},
        async () => new Response("nope", { status: 500 }),
        async () => undefined,
      );
      expect(code).toBe(1);
      expect(stderr).toHaveBeenCalledWith(expect.stringContaining("verification failed"));
    } finally {
      stdout.mockRestore();
      stderr.mockRestore();
    }
  });
});

describe("deployWebsite dry run", () => {
  let temp: string | undefined;

  afterEach(() => {
    if (temp) {
      rmSync(temp, { recursive: true, force: true });
      temp = undefined;
    }
  });

  function writeBuild(): string {
    temp = mkdtempSync(join(tmpdir(), "website-deploy-"));
    mkdirSync(join(temp, ".open-next", "server-functions", "default"), { recursive: true });
    writeFileSync(join(temp, ".open-next", "open-next.output.json"), JSON.stringify(sampleOutput));
    return temp;
  }

  it("reports the planned resources without AWS or Cloudflare credentials", async () => {
    const root = writeBuild();
    const config = parseDeployArgs(
      [
        "--domain",
        "example.com",
        "--region",
        "us-west-2",
        "--account-id",
        "123456789012",
        "--dry-run",
        "--skip-build",
      ],
      { env: {}, packageRoot: root },
    );
    const lines: string[] = [];
    const result = await deployWebsite(config, (line) => lines.push(line));
    const output = lines.join("\n");

    expect(result).toEqual({ url: "https://example.com", dryRun: true });
    expect(output).toContain("dry run: no AWS or Cloudflare changes will be made");
    expect(output).toContain("AWS region: us-west-2");
    expect(output).toContain("personal-website-assets-123456789012");
    expect(output).toContain("personal-website-tag-cache");
    expect(output).toContain("personal-website-revalidation.fifo");
    expect(output).toContain("personal-website-server");
    expect(output).toContain("personal-website-image");
    expect(output).toContain("personal-website-revalidation");
    expect(output).toContain("example.com, www.example.com");
    expect(output).toContain("would ensure CloudFront redirect function personal-website-redirect");
    expect(output).toContain("deployed URL would be https://example.com");
  });

  it("fails with a clear message when the OpenNext build is missing", async () => {
    temp = mkdtempSync(join(tmpdir(), "website-deploy-"));
    const config = parseDeployArgs(["--domain", "example.com", "--dry-run", "--skip-build"], {
      env: {},
      packageRoot: temp,
    });
    await expect(deployWebsite(config, () => undefined)).rejects.toThrow(/No OpenNext build found/);
  });

  it("reads the OpenNext manifest and zips a bundle directory", () => {
    const root = writeBuild();
    mkdirSync(join(root, "bundle", "nested"), { recursive: true });
    writeFileSync(join(root, "bundle", "index.mjs"), "export const handler = () => {};");
    writeFileSync(join(root, "bundle", "nested", "file.txt"), "hello");
    const output = readOpenNextOutput(join(root, ".open-next"));
    expect(output.behaviors).toHaveLength(3);
    const zip = zipDirectory(join(root, "bundle"));
    expect(zip.length).toBeGreaterThan(0);
  });
});
