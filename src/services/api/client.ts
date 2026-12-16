import { create } from 'apisauce';
import { env } from '@config/env';
import { attachInterceptors } from './interceptors';

export const apiClient = create({
  baseURL: env.API_URL,
  timeout: env.API_TIMEOUT,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

attachInterceptors(apiClient);
