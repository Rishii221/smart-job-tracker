import { useCallback, useEffect, useRef, useState } from "react";

function resolveValue(value) {
  return typeof value === "function" ? value() : value;
}

function serialize(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return undefined;
  }
}

/**
 * Read a JSON value from LocalStorage and persist later state changes.
 * Invalid stored values use `invalidValue` when provided and are left intact
 * until the caller changes state, so startup never destroys an existing key.
 */
export default function useLocalStorage(
  key,
  initialValue,
  { validate = () => true, invalidValue, persistInitial = true } = {},
) {
  const lastPersistedValue = useRef(undefined);
  const writesBlocked = useRef(false);
  const storageStatusRef = useRef("ready");
  const [value, setValue] = useState(() => {
    const fallback = resolveValue(initialValue);
    const invalidFallback =
      invalidValue === undefined ? fallback : resolveValue(invalidValue);

    if (typeof window === "undefined") {
      writesBlocked.current = true;
      storageStatusRef.current = "unavailable";
      lastPersistedValue.current = serialize(invalidFallback);
      return invalidFallback;
    }

    try {
      const storedValue = window.localStorage.getItem(key);
      if (storedValue === null) {
        if (!persistInitial) lastPersistedValue.current = serialize(fallback);
        return fallback;
      }

      try {
        const parsedValue = JSON.parse(storedValue);
        if (validate(parsedValue)) {
          lastPersistedValue.current = serialize(parsedValue);
          return parsedValue;
        }
      } catch {
        // Treat malformed JSON and validator failures as an invalid saved value.
      }

      writesBlocked.current = true;
      storageStatusRef.current = "invalid-data";
    } catch {
      // Storage may be unavailable in private browsing or restricted contexts.
      writesBlocked.current = true;
      storageStatusRef.current = "unavailable";
    }

    lastPersistedValue.current = serialize(invalidFallback);
    return invalidFallback;
  });
  const [storageStatus, setStorageStatus] = useState(
    () => storageStatusRef.current,
  );

  useEffect(() => {
    const serializedValue = serialize(value);
    if (
      writesBlocked.current ||
      serializedValue === undefined ||
      serializedValue === lastPersistedValue.current
    )
      return;

    try {
      window.localStorage.setItem(key, serializedValue);
      lastPersistedValue.current = serializedValue;
    } catch {
      // Keep the in-memory state usable when storage is full or disabled.
      storageStatusRef.current = "unavailable";
      setStorageStatus("unavailable");
    }
  }, [key, value]);

  // Explicit recovery is reserved for user-confirmed replacement of saved data.
  const replaceStoredValue = useCallback(
    (nextValue) => {
      const serializedValue = serialize(nextValue);
      if (serializedValue === undefined) return false;
      try {
        window.localStorage.setItem(key, serializedValue);
        lastPersistedValue.current = serializedValue;
        writesBlocked.current = false;
        storageStatusRef.current = "ready";
        setStorageStatus("ready");
        setValue(nextValue);
        return true;
      } catch {
        setStorageStatus("unavailable");
        return false;
      }
    },
    [key],
  );

  return [value, setValue, storageStatus, replaceStoredValue];
}
