import { istHandler } from '@test/msw/ist';
import { appStatusIstRoutes } from './appStatus.mockApi';

/** MSW handlers for Jest. */
export const appStatusHandlers = [istHandler(appStatusIstRoutes)];
