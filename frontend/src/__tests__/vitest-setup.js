import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import '@testing-library/react'

// Node 25+ expõe um localStorage global próprio, que fica indisponível
// sem --localstorage-file e acaba substituindo o localStorage do jsdom
// por undefined. Cria um storage em memória isolado por arquivo de teste.
let nodeStorage;
try {
  nodeStorage = globalThis.localStorage;
} catch {
  nodeStorage = undefined;
}

if (!nodeStorage) {
  const data = new Map();
  const storage = {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key) {
      const k = String(key);
      return data.has(k) ? data.get(k) : null;
    },
    key(index) {
      return Array.from(data.keys())[index] ?? null;
    },
    removeItem(key) {
      data.delete(String(key));
    },
    setItem(key, value) {
      data.set(String(key), String(value));
    },
  };

  Object.defineProperty(globalThis, 'localStorage', {
    value: storage,
    configurable: true,
    writable: true,
  });

  try {
    Object.defineProperty(window, 'localStorage', {
      value: storage,
      configurable: true,
      writable: true,
    });
  } catch {
    // window pode ser somente leitura em alguns ambientes
  }
}

afterEach(() => {
  cleanup();
})
