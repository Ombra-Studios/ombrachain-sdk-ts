export class OmbraNetworkError extends Error {
  constructor(message: string, public status?: number, public body?: unknown) {
    super(message);
    this.name = "OmbraNetworkError";
  }
}

export class OmbraApiError extends Error {
  constructor(message: string, public status: number, public body?: unknown) {
    super(message);
    this.name = "OmbraApiError";
  }
}

export interface FetchOptions {
  endpoint: string;
  apiKey?: string;
  timeoutMs?: number;
  retries?: number;
}

export async function fetchJSON<T = unknown>(
  path: string,
  opts: FetchOptions,
  init?: RequestInit
): Promise<T> {
  const url = `${opts.endpoint.replace(/\/$/, "")}${path}`;
  const timeout = opts.timeoutMs ?? 30_000;
  const maxRetries = opts.retries ?? 2;

  const headers: Record<string, string> = {
    "Accept": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (init?.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (opts.apiKey) {
    headers["X-API-Key"] = opts.apiKey;
  }

  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, { ...init, headers, signal: ctrl.signal });
      clearTimeout(t);
      const text = await res.text();
      let body: unknown;
      try {
        body = text ? JSON.parse(text) : null;
      } catch {
        body = text;
      }
      if (!res.ok) {
        throw new OmbraApiError(
          `HTTP ${res.status} on ${path}: ${typeof body === "string" ? body : JSON.stringify(body)}`,
          res.status,
          body
        );
      }
      return body as T;
    } catch (err) {
      clearTimeout(t);
      lastErr = err;
      if (err instanceof OmbraApiError && err.status < 500) throw err;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 250 * Math.pow(2, attempt)));
        continue;
      }
    }
  }
  if (lastErr instanceof OmbraApiError) throw lastErr;
  throw new OmbraNetworkError(`Network error on ${path}: ${(lastErr as Error)?.message ?? "unknown"}`);
}
