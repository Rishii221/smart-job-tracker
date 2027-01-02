const configuredBaseUrl = import.meta.env?.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (
  configuredBaseUrl || "http://localhost:5001/api"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, { status = null, details, cause } = {}) {
    super(message, { cause });
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export async function request(path, { method = "GET", body, signal } = {}) {
  const serializedBody = body === undefined ? undefined : JSON.stringify(body);
  let response;
  let text;
  try {
    response = await fetch(API_BASE_URL + "/" + path.replace(/^\/+/, ""), {
      method,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: serializedBody }),
      ...(signal ? { signal } : {}),
    });
    text = await response.text();
  } catch (error) {
    if (error?.name === "AbortError" || signal?.aborted) throw error;
    throw new ApiError("Unable to reach the API. Please try again.", {
      cause: error,
    });
  }

  let data;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (response.ok) {
        throw new ApiError("The API returned an invalid JSON response.", {
          status: response.status,
        });
      }
    }
  }

  if (
    response.ok &&
    !text &&
    response.status !== 204 &&
    response.status !== 205
  ) {
    throw new ApiError("The API returned an invalid JSON response.", {
      status: response.status,
    });
  }

  if (!response.ok) {
    const message =
      typeof data?.message === "string" && data.message
        ? data.message
        : "API request failed (" + response.status + ").";
    throw new ApiError(message, {
      status: response.status,
      details: data?.details,
    });
  }
  return data;
}

export const api = {
  get: (path, options) => request(path, { ...options, method: "GET" }),
  post: (path, body, options) =>
    request(path, { ...options, method: "POST", body }),
  patch: (path, body, options) =>
    request(path, { ...options, method: "PATCH", body }),
  put: (path, body, options) =>
    request(path, { ...options, method: "PUT", body }),
  delete: (path, options) => request(path, { ...options, method: "DELETE" }),
};
