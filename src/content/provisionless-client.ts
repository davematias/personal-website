import { createApiClient, type ApiClient, type paths } from "@provisionless/api-client";

import { requireProvisionlessApiUrl } from "../lib/config.ts";

export const PROVISIONLESS_API_USERNAME_ENV = "PROVISIONLESS_API_USERNAME";
export const PROVISIONLESS_API_PASSWORD_ENV = "PROVISIONLESS_API_PASSWORD";
export const PROVISIONLESS_SESSION_COOKIE = "provisionless_session";
export const DEFAULT_PROVISIONLESS_TIMEOUT_MS = 10_000;

export type ProvisionlessContentEntry =
  paths["/content/{slug}"]["get"]["responses"][200]["content"]["application/json"]["entries"][number];
export type ProvisionlessContentType =
  paths["/content-types"]["get"]["responses"][200]["content"]["application/json"]["contentTypes"][number];
export type ProvisionlessUser =
  paths["/auth/me"]["get"]["responses"][200]["content"]["application/json"]["user"];

export type ProvisionlessApiErrorCode =
  | "configuration"
  | "network"
  | "timeout"
  | "http"
  | "unauthorized"
  | "malformed";

export class ProvisionlessApiError extends Error {
  readonly code: ProvisionlessApiErrorCode;
  readonly status?: number;

  constructor(
    message: string,
    options: { code: ProvisionlessApiErrorCode; status?: number; cause?: unknown },
  ) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "ProvisionlessApiError";
    this.code = options.code;
    if (options.status !== undefined) {
      this.status = options.status;
    }
  }
}

export interface ProvisionlessCredentials {
  username: string;
  password: string;
}

type SiteEnv = Record<string, string | undefined>;
type FetchImpl = (input: Request) => Promise<Response>;

/** Reads credentials from the server environment; throws when only one half is configured. */
export function provisionlessCredentials(
  env: SiteEnv = process.env,
): ProvisionlessCredentials | undefined {
  const username = env.PROVISIONLESS_API_USERNAME?.trim();
  const password = env.PROVISIONLESS_API_PASSWORD;
  const hasUsername = username !== undefined && username !== "";
  const hasPassword = password !== undefined && password.trim() !== "";
  if (!hasUsername && !hasPassword) {
    return undefined;
  }
  if (!hasUsername || !hasPassword || password === undefined || username === undefined) {
    throw new ProvisionlessApiError(
      "Both PROVISIONLESS_API_USERNAME and PROVISIONLESS_API_PASSWORD must be configured together",
      { code: "configuration" },
    );
  }
  return { username, password };
}

export function requireProvisionlessCredentials(
  env: SiteEnv = process.env,
): ProvisionlessCredentials {
  const credentials = provisionlessCredentials(env);
  if (!credentials) {
    throw new ProvisionlessApiError(
      "Provisionless API credentials are not configured: set PROVISIONLESS_API_USERNAME and PROVISIONLESS_API_PASSWORD",
      { code: "configuration" },
    );
  }
  return credentials;
}

function readSetCookies(headers: Headers): string[] {
  const withGetter = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof withGetter.getSetCookie === "function") {
    return withGetter.getSetCookie();
  }
  const raw = headers.get("set-cookie");
  if (!raw) {
    return [];
  }
  return raw.split(/,(?=\s*[^;=]+=)/);
}

function extractSessionCookie(headers: Headers): string | undefined {
  const prefix = `${PROVISIONLESS_SESSION_COOKIE}=`;
  for (const cookie of readSetCookies(headers)) {
    const pair = cookie.split(";")[0]?.trim();
    if (pair?.startsWith(prefix) && pair.length > prefix.length) {
      return pair;
    }
  }
  return undefined;
}

function isTimeoutError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("name" in error)) {
    return false;
  }
  const name = (error as { name?: unknown }).name;
  return name === "TimeoutError" || name === "AbortError";
}

function errorDetail(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "error" in error) {
    const message = (error as { error?: unknown }).error;
    if (typeof message === "string" && message.trim() !== "") {
      return message;
    }
  }
  return undefined;
}

function httpError(response: Response, error: unknown): ProvisionlessApiError {
  const detail = errorDetail(error);
  const message = `Provisionless API request failed with HTTP ${response.status}${detail ? `: ${detail}` : ""}`;
  return new ProvisionlessApiError(message, {
    code: response.status === 401 ? "unauthorized" : "http",
    status: response.status,
  });
}

interface ApiResult<T> {
  data?: T;
  error?: unknown;
  response: Response;
}

export interface ProvisionlessClientOptions {
  /** API base URL; defaults to PROVISIONLESS_API_URL. */
  baseUrl?: string;
  /** Server-only username; defaults to PROVISIONLESS_API_USERNAME. */
  username?: string;
  /** Server-only password; defaults to PROVISIONLESS_API_PASSWORD. */
  password?: string;
  env?: SiteEnv;
  /** Per-request timeout in milliseconds; defaults to 10 seconds. */
  timeoutMs?: number;
  fetchImpl?: FetchImpl;
}

export interface ProvisionlessSessionClient {
  readonly client: ApiClient;
  login(): Promise<ProvisionlessUser>;
  getCurrentUser(): Promise<ProvisionlessUser>;
  getContentTypes(): Promise<ProvisionlessContentType[]>;
  getContentEntries(slug: string): Promise<ProvisionlessContentEntry[]>;
  getContentEntry(slug: string, id: string): Promise<ProvisionlessContentEntry>;
  hasSession(): boolean;
  clearSession(): void;
}

/**
 * Creates a typed Provisionless API client for server-side use. Node's fetch has no cookie jar, so
 * this wrapper captures the `provisionless_session` cookie from login, sends it on later requests,
 * retries once after re-authenticating on 401, and converts failures to typed errors.
 */
export function createProvisionlessClient(
  options: ProvisionlessClientOptions = {},
): ProvisionlessSessionClient {
  const env = options.env ?? process.env;
  let baseUrl: string;
  try {
    baseUrl = options.baseUrl ?? requireProvisionlessApiUrl(env);
  } catch (error) {
    throw new ProvisionlessApiError(
      error instanceof Error ? error.message : "PROVISIONLESS_API_URL is not configured",
      { code: "configuration", cause: error },
    );
  }

  const envCredentials = provisionlessCredentials(env);
  const username = options.username ?? envCredentials?.username;
  const password = options.password ?? envCredentials?.password;
  if (!username || !password) {
    throw new ProvisionlessApiError(
      "Provisionless API credentials are not configured: set PROVISIONLESS_API_USERNAME and PROVISIONLESS_API_PASSWORD",
      { code: "configuration" },
    );
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_PROVISIONLESS_TIMEOUT_MS;
  const fetchImpl: FetchImpl = options.fetchImpl ?? ((input: Request) => fetch(input));
  let sessionCookie: string | undefined;

  const sessionFetch = async (input: Request): Promise<Response> => {
    const headers = new Headers(input.headers);
    if (sessionCookie && !headers.has("cookie")) {
      headers.set("cookie", sessionCookie);
    }
    const timeoutSignal = timeoutMs > 0 ? AbortSignal.timeout(timeoutMs) : undefined;
    const signal =
      timeoutSignal === undefined
        ? undefined
        : input.signal === undefined
          ? timeoutSignal
          : AbortSignal.any([input.signal, timeoutSignal]);
    const request = new Request(input, {
      headers,
      ...(signal === undefined ? {} : { signal }),
    });

    let response: Response;
    try {
      response = await fetchImpl(request);
    } catch (error) {
      if (isTimeoutError(error)) {
        throw new ProvisionlessApiError(
          `Provisionless API request timed out after ${timeoutMs}ms`,
          {
            code: "timeout",
            cause: error,
          },
        );
      }
      throw new ProvisionlessApiError("Network request to the Provisionless API failed", {
        code: "network",
        cause: error,
      });
    }

    const cookie = extractSessionCookie(response.headers);
    if (cookie) {
      sessionCookie = cookie;
    }
    return response;
  };

  const client = createApiClient({
    baseUrl,
    credentials: "omit",
    fetch: sessionFetch,
  });

  const clearSession = (): void => {
    sessionCookie = undefined;
  };

  const login = async (): Promise<ProvisionlessUser> => {
    clearSession();
    const result = await client.POST("/auth/login", {
      body: { username, password },
    });
    if (result.error !== undefined || !result.response.ok) {
      throw httpError(result.response, result.error);
    }
    const user = result.data?.user;
    if (!user || typeof user.id !== "string" || typeof user.username !== "string") {
      throw new ProvisionlessApiError("Provisionless API login returned a malformed response", {
        code: "malformed",
        status: result.response.status,
      });
    }
    if (!sessionCookie) {
      throw new ProvisionlessApiError("Provisionless API login did not return a session cookie", {
        code: "malformed",
        status: result.response.status,
      });
    }
    return user;
  };

  const unwrap = async <T>(
    request: () => Promise<ApiResult<T>>,
    validate: (data: T) => boolean,
    operation: string,
  ): Promise<T> => {
    if (!sessionCookie) {
      await login();
    }
    let result: ApiResult<T>;
    try {
      result = await request();
    } catch (error) {
      if (error instanceof ProvisionlessApiError) {
        throw error;
      }
      throw new ProvisionlessApiError(`Network request to the Provisionless API failed`, {
        code: "network",
        cause: error,
      });
    }
    if (result.response.status === 401) {
      clearSession();
      await login();
      result = await request();
    }
    if (result.error !== undefined || !result.response.ok) {
      throw httpError(result.response, result.error);
    }
    if (result.data === undefined || !validate(result.data)) {
      throw new ProvisionlessApiError(
        `Provisionless API returned a malformed response for ${operation}`,
        { code: "malformed", status: result.response.status },
      );
    }
    return result.data;
  };

  return {
    client,
    login,
    getCurrentUser: async () => {
      const data = await unwrap(
        () => client.GET("/auth/me"),
        (payload) =>
          typeof payload.user === "object" &&
          payload.user !== null &&
          typeof payload.user.id === "string",
        "GET /auth/me",
      );
      return data.user;
    },
    getContentTypes: async () => {
      const data = await unwrap(
        () => client.GET("/content-types"),
        (payload) => Array.isArray(payload.contentTypes),
        "GET /content-types",
      );
      return data.contentTypes;
    },
    getContentEntries: async (slug) => {
      const data = await unwrap(
        () =>
          client.GET("/content/{slug}", {
            params: { path: { slug } },
          }),
        (payload) => Array.isArray(payload.entries),
        `GET /content/${slug}`,
      );
      return data.entries;
    },
    getContentEntry: async (slug, id) => {
      const data = await unwrap(
        () =>
          client.GET("/content/{slug}/{id}", {
            params: { path: { slug, id } },
          }),
        (payload) =>
          typeof payload.entry === "object" &&
          payload.entry !== null &&
          typeof payload.entry.id === "string",
        `GET /content/${slug}/${id}`,
      );
      return data.entry;
    },
    hasSession: () => sessionCookie !== undefined,
    clearSession,
  };
}
