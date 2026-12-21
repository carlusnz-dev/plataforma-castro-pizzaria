import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

function ensureWebStorage(name: 'localStorage' | 'sessionStorage'): void {
  const windowStorage = typeof window !== 'undefined' ? window[name] : undefined;
  const resolvedStorage =
    windowStorage && typeof windowStorage.clear === 'function'
      ? windowStorage
      : createMemoryStorage();

  if (typeof window !== 'undefined' && window[name] !== resolvedStorage) {
    Object.defineProperty(window, name, {
      configurable: true,
      writable: true,
      value: resolvedStorage,
    });
  }

  Object.defineProperty(globalThis, name, {
    configurable: true,
    writable: true,
    value: resolvedStorage,
  });
}

ensureWebStorage('localStorage');
ensureWebStorage('sessionStorage');

afterEach(() => {
  cleanup();
});
