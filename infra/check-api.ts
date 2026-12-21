import { fileURLToPath } from "node:url";

import { requireProvisionlessApiUrl } from "../src/lib/config.ts";

export interface ApiCheckResult {
  ok: boolean;
  status?: number;
  detail?: string;
}

/** Probes the Provisionless API health endpoint and checks for its expected `{ status: "ok" }` body. */
export async function checkProvisionlessApi(
  baseUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ApiCheckResult> {
  const url = `${baseUrl.replace(/\/+$/, "")}/health`;
  try {
    const response = await fetchImpl(url);
    const body = await response.text();
    if (response.status !== 200) {
      return { ok: false, status: response.status, detail: `expected 200 from ${url}` };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(body) as unknown;
    } catch {
      return { ok: false, status: response.status, detail: `${url} did not return JSON` };
    }
    const status =
      typeof parsed === "object" && parsed !== null
        ? (parsed as Record<string, unknown>).status
        : undefined;
    if (status !== "ok") {
      return {
        ok: false,
        status: response.status,
        detail: `${url} returned an unexpected health body`,
      };
    }
    return { ok: true, status: response.status };
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? error.message : String(error) };
  }
}

const CHECK_API_HELP = `Usage: npm run check:api -- [options]

Checks that the existing Provisionless API is reachable and healthy.

Options:
  --url <url>   API base URL (default: $PROVISIONLESS_API_URL)
  -h, --help    Show this help
`;

export async function runCheckApiCli(
  argv: readonly string[],
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<number> {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(CHECK_API_HELP);
    return 0;
  }
  try {
    let baseUrl: string | undefined;
    for (let index = 0; index < argv.length; index += 1) {
      const raw = argv[index] ?? "";
      if (raw === "--url" || raw.startsWith("--url=")) {
        const value = raw.includes("=") ? raw.slice(raw.indexOf("=") + 1) : argv[++index];
        if (!value) {
          throw new Error("Missing value for --url");
        }
        baseUrl = value;
      } else {
        throw new Error(`Unknown option: ${raw}`);
      }
    }
    const resolvedUrl = baseUrl ?? requireProvisionlessApiUrl(env);
    const result = await checkProvisionlessApi(resolvedUrl, fetchImpl);
    if (!result.ok) {
      process.stderr.write(
        `[api] health check failed for ${resolvedUrl}${result.detail ? `: ${result.detail}` : ""}\n`,
      );
      return 1;
    }
    process.stdout.write(`[api] ${resolvedUrl} is healthy (HTTP ${result.status})\n`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`[api] ${message}\n`);
    return 1;
  }
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  runCheckApiCli(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
