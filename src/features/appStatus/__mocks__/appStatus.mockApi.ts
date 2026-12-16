import type { IstMockRoutes } from '@services/api/ist/istMock';
import { buildAppConfigDto } from './appStatus.fixtures';

/** IST fixture routes (dev mock in app/bootstrap/mockApi.ts and Jest). */
export const appStatusIstRoutes: IstMockRoutes = {
  'ist_app.getAppConfig': () => buildAppConfigDto(),
};
