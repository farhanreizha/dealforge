export type ApiFieldDetails = Record<string, string[] | undefined>;

export class ApiClientError extends Error {
  readonly status: number;
  readonly details: ApiFieldDetails;

  constructor(message: string, status: number, details: ApiFieldDetails = {}) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.details = details;
  }

  get firstDetail(): string | null {
    for (const messages of Object.values(this.details)) {
      if (messages && messages.length > 0 && messages[0]) {
        return messages[0];
      }
    }
    return null;
  }

  getFieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [key, messages] of Object.entries(this.details)) {
      if (messages && messages.length > 0 && messages[0]) {
        out[key] = messages[0];
      }
    }
    return out;
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  /** Optional fetch implementation override for offline unit tests. */
  fetchImpl?: typeof fetch;
}

/**
 * Shared client-side HTTP seam for DealForge JSON routes.
 * Safely parses responses (even on non-JSON 500/proxy bodies) and throws typed
 * `ApiClientError` instances carrying server messages and Zod field `details`.
 */
export async function apiRequest<T>(
  url: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const doFetch = options.fetchImpl ?? fetch;
  const hasBody = options.body !== undefined;

  let res: Response;
  try {
    res = await doFetch(url, {
      method: options.method ?? "GET",
      headers: hasBody ? { "Content-Type": "application/json" } : undefined,
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch {
    throw new ApiClientError(
      "Network error. Please check your connection and try again.",
      0
    );
  }

  const parsed: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const errorPayload =
      parsed && typeof parsed === "object"
        ? (parsed as { error?: unknown; details?: unknown })
        : {};
    const rawDetails =
      errorPayload.details && typeof errorPayload.details === "object"
        ? (errorPayload.details as ApiFieldDetails)
        : {};
    const baseMessage =
      typeof errorPayload.error === "string" && errorPayload.error.trim()
        ? errorPayload.error
        : `Request failed (${res.status}).`;

    throw new ApiClientError(baseMessage, res.status, rawDetails);
  }

  return parsed as T;
}

export function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    return err.firstDetail ?? err.message;
  }
  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }
  return fallback;
}

export function extractFieldErrors(err: unknown): Record<string, string> {
  if (err instanceof ApiClientError) {
    return err.getFieldErrors();
  }
  return {};
}
