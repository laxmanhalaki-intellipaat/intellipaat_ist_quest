/** In-memory MMKV for Jest (the real module needs the Nitro native runtime). */
type Value = string | number | boolean | ArrayBuffer;

export function createMMKV(_config?: { id?: string }) {
  const map = new Map<string, Value>();
  return {
    set: (key: string, value: Value) => {
      map.set(key, value);
    },
    getString: (key: string) => {
      const v = map.get(key);
      return typeof v === 'string' ? v : undefined;
    },
    getNumber: (key: string) => {
      const v = map.get(key);
      return typeof v === 'number' ? v : undefined;
    },
    getBoolean: (key: string) => {
      const v = map.get(key);
      return typeof v === 'boolean' ? v : undefined;
    },
    contains: (key: string) => map.has(key),
    remove: (key: string) => map.delete(key),
    getAllKeys: () => [...map.keys()],
    clearAll: () => map.clear(),
  };
}

export const useMMKV = createMMKV;
