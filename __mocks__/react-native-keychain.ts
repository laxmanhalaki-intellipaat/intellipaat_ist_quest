const store = new Map<string, { username: string; password: string }>();
const key = (opts?: { service?: string }) => opts?.service ?? 'default';

export const setGenericPassword = jest.fn(
  async (username: string, password: string, opts?: { service?: string }) => {
    store.set(key(opts), { username, password });
    return { service: key(opts), storage: 'mock' };
  },
);
export const getGenericPassword = jest.fn(
  async (opts?: { service?: string }) => {
    const v = store.get(key(opts));
    return v ? { ...v, service: key(opts), storage: 'mock' } : false;
  },
);
export const resetGenericPassword = jest.fn(
  async (opts?: { service?: string }) => {
    store.delete(key(opts));
    return true;
  },
);
export const hasGenericPassword = jest.fn(async (opts?: { service?: string }) =>
  store.has(key(opts)),
);
