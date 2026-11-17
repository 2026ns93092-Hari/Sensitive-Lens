export type ApiErrorPayload = {
  code: string;
  message: string;
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Fetcher = typeof fetch;

const defaultFetcher: Fetcher = (input, init) => globalThis.fetch(input, init);

export class ApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly fetcher: Fetcher = defaultFetcher,
  ) {}

  async get<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: "GET" });
  }

  async post<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  async getResponse(path: string): Promise<Response> {
    const response = await this.fetcher(new URL(path, this.baseUrl), {
      method: "GET",
    });
    if (!response.ok) {
      const payload: unknown = await response.json();
      const error = parseApiError(payload);
      throw new ApiError(response.status, error.code, error.message);
    }
    return response;
  }

  private async request<T>(path: string, init: Parameters<Fetcher>[1]): Promise<T> {
    const response = await this.fetcher(new URL(path, this.baseUrl), init);
    const payload: unknown = await response.json();
    if (!response.ok) {
      const error = parseApiError(payload);
      throw new ApiError(response.status, error.code, error.message);
    }
    return payload as T;
  }
}

function parseApiError(value: unknown): ApiErrorPayload {
  if (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    "message" in value &&
    typeof value.code === "string" &&
    typeof value.message === "string"
  ) {
    return { code: value.code, message: value.message };
  }
  return {
    code: "INVALID_ERROR_RESPONSE",
    message: "The server returned an invalid error response.",
  };
}
