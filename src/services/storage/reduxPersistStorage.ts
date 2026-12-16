import type { Storage } from 'redux-persist';
import { storage } from './mmkv';

/** MMKV adapter for redux-persist. */
export const reduxPersistStorage: Storage = {
  setItem: (key: string, value: string) => {
    storage.set(key, value);
    return Promise.resolve(true);
  },
  getItem: (key: string) => Promise.resolve(storage.getString(key) ?? null),
  removeItem: (key: string) => {
    storage.remove(key);
    return Promise.resolve();
  },
};
