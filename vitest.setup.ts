import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";

function createStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => {
      store.clear();
    },
    getItem: (key: string) => (store.has(key) ? (store.get(key) ?? null) : null),
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

// Node exposes an experimental `localStorage` global that shadows jsdom's, so install a working
// in-memory implementation for the test environment.
Object.defineProperty(globalThis, "localStorage", {
  value: createStorage(),
  configurable: true,
  writable: true,
});

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  globalThis.localStorage?.clear();
});
