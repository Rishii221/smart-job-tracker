import { afterEach, describe, expect, it, vi } from "vitest";
import { API_BASE_URL, ApiError, api } from "./client.js";

const fetchMock = vi.fn();

function response(status, body) {
  return { status, ok: status >= 200 && status < 300, text: async () => body };
}

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("API client", () => {
  it("sends GET without a body and returns parsed JSON", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(response(200, '{"success":true}'));
    const controller = new AbortController();
    await expect(
      api.get("/applications", { signal: controller.signal }),
    ).resolves.toEqual({ success: true });
    expect(fetchMock).toHaveBeenCalledWith(API_BASE_URL + "/applications", {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
  });

  it.each([
    ["post", "POST"],
    ["patch", "PATCH"],
    ["put", "PUT"],
  ])("serializes %s requests without retries", async (method, verb) => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(response(200, '{"success":true}'));
    await api[method]("/applications", { title: "Engineer" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(API_BASE_URL + "/applications", {
      method: verb,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: '{"title":"Engineer"}',
    });
  });

  it("sends DELETE without a body", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(response(204, ""));
    await expect(api.delete("/applications/id")).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
    expect(fetchMock.mock.calls[0][1]).not.toHaveProperty("body");
  });

  it("exposes backend error messages and details", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(
      response(409, '{"message":"Conflict","details":{"conflicting":1}}'),
    );
    const error = await api
      .post("/applications/import", {})
      .catch((value) => value);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      message: "Conflict",
      status: 409,
      details: { conflicting: 1 },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports network failures without retrying mutations", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(api.put("/applications/replace", {})).rejects.toMatchObject({
      name: "ApiError",
      status: null,
      message: "Unable to reach the API. Please try again.",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("handles non-JSON errors and malformed successful responses", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock
      .mockResolvedValueOnce(response(502, "<html>Bad gateway</html>"))
      .mockResolvedValueOnce(response(200, "not json"));
    await expect(api.get("/settings")).rejects.toMatchObject({
      status: 502,
      message: "API request failed (502).",
    });
    await expect(api.get("/settings")).rejects.toMatchObject({
      status: 200,
      message: "The API returned an invalid JSON response.",
    });
  });

  it("preserves abort errors", async () => {
    vi.stubGlobal("fetch", fetchMock);
    const error = new DOMException("Aborted", "AbortError");
    fetchMock.mockRejectedValue(error);
    await expect(api.get("/settings")).rejects.toBe(error);
  });
});

it("rejects an empty successful response when JSON is expected", async () => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockResolvedValue(response(200, ""));
  await expect(api.get("/settings")).rejects.toMatchObject({
    status: 200,
    message: "The API returned an invalid JSON response.",
  });
});
