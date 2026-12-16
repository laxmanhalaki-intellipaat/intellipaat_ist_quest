import MockAdapter from 'axios-mock-adapter';
import { appStatusIstRoutes } from '@features/appStatus/__mocks__/appStatus.mockApi';
import { apiClient, istClient } from '@services/api';
import { resolveIstMock } from '@services/api/ist/istMock';
import { resolveQuestMock } from '@services/api/quest/questMock';
import { logger } from '@utils/logger';

/**
 * Dev builds with USE_MOCK_API=true: the IST API answers from the real
 * samples (services/api/quest/__samples__) through the real client, so
 * interceptors, mappers and slices all run. Unknown routes pass through.
 * Demo login: aarav.mehta / Student@123.
 */
export function enableMockApi() {
  const mock = new MockAdapter(apiClient.axiosInstance, {
    delayResponse: 400,
    onNoMatch: 'passthrough',
  });
  mock.onAny().reply(config => {
    const url = `${config.url ?? ''}${
      config.params ? `?${new URLSearchParams(config.params).toString()}` : ''
    }`;
    const reply = resolveQuestMock(
      config.method ?? 'get',
      url,
      config.data,
      config.headers?.Authorization as string | undefined,
    );
    return (
      reply ?? [404, { code: 'mock_no_route', message: `No mock for ${url}` }]
    );
  });

  // Legacy IST mobile API: only the public app-status call is left
  const istMock = new MockAdapter(istClient.axiosInstance, {
    delayResponse: 400,
  });
  istMock
    .onPost()
    .reply(config =>
      resolveIstMock(appStatusIstRoutes, config.url ?? '', config.data),
    );

  logger.debug(
    '[api] mock API enabled — set USE_MOCK_API=false in .env to use the real server',
  );
  return mock;
}
