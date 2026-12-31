import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import useLocalStorage from "./useLocalStorage.js";

function StorageHarness({
  initialValue = [],
  validate = Array.isArray,
  invalidValue = [],
}) {
  const [items, setItems] = useLocalStorage("test.items.v1", initialValue, {
    validate,
    invalidValue,
  });
  const [label, setLabel] = useState("");
  return (
    <div>
      <output aria-label="stored items">{JSON.stringify(items)}</output>
      <input
        aria-label="new item"
        value={label}
        onChange={(event) => setLabel(event.target.value)}
      />
      <button
        type="button"
        onClick={() => {
          setItems((current) => [...current, label]);
          setLabel("");
        }}
      >
        Add item
      </button>
    </div>
  );
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("useLocalStorage", () => {
  it("writes initial data when storage is empty and syncs later updates", async () => {
    const user = userEvent.setup();
    render(<StorageHarness initialValue={["sample"]} />);
    expect(localStorage.getItem("test.items.v1")).toBe('["sample"]');
    await user.type(screen.getByRole("textbox", { name: "new item" }), "saved");
    await user.click(screen.getByRole("button", { name: "Add item" }));
    expect(localStorage.getItem("test.items.v1")).toBe('["sample","saved"]');
  });

  it("loads valid data and avoids an unnecessary write", () => {
    const savedJson = '["existing"]';
    localStorage.setItem("test.items.v1", savedJson);
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    render(<StorageHarness initialValue={["sample"]} />);
    expect(screen.getByLabelText("stored items")).toHaveTextContent(
      '["existing"]',
    );
    expect(localStorage.getItem("test.items.v1")).toBe(savedJson);
    expect(setItem).not.toHaveBeenCalled();
  });

  it("uses the safe fallback without overwriting corrupted data during state changes", async () => {
    const user = userEvent.setup();
    localStorage.setItem("test.items.v1", "{invalid json");
    render(<StorageHarness initialValue={["sample"]} />);
    expect(screen.getByLabelText("stored items")).toHaveTextContent("[]");
    expect(localStorage.getItem("test.items.v1")).toBe("{invalid json");
    await user.type(
      screen.getByRole("textbox", { name: "new item" }),
      "recovered",
    );
    await user.click(screen.getByRole("button", { name: "Add item" }));
    expect(screen.getByLabelText("stored items")).toHaveTextContent(
      '["recovered"]',
    );
    expect(localStorage.getItem("test.items.v1")).toBe("{invalid json");
  });

  it("uses its safe fallback when LocalStorage reads throw", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    render(<StorageHarness initialValue={["sample"]} />);
    expect(screen.getByLabelText("stored items")).toHaveTextContent("[]");
  });

  it("keeps the UI usable when LocalStorage writes throw", async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage unavailable");
    });
    render(<StorageHarness initialValue={[]} />);
    await user.type(
      screen.getByRole("textbox", { name: "new item" }),
      "memory only",
    );
    await user.click(screen.getByRole("button", { name: "Add item" }));
    expect(screen.getByLabelText("stored items")).toHaveTextContent(
      '["memory only"]',
    );
  });
});
