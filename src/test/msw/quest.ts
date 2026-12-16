import { http, HttpResponse } from 'msw';
import { resolveQuestMock } from '@services/api/quest/questMock';

/**
 * Jest: every IST API route ({API_URL} = …/wp-json/ist/v1) answered from the
 * real samples by the shared route table. Override per test with server.use().
 */
export const questHandlers = [
  http.all('*/wp-json/ist/v1/*', async ({ request }) => {
    const text =
      request.method === 'GET' || request.method === 'DELETE'
        ? ''
        : await request.text();
    const reply = resolveQuestMock(
      request.method,
      request.url,
      text,
      request.headers.get('Authorization'),
    );
    if (!reply) return undefined;
    const [status, body] = reply;
    return HttpResponse.json(body as Record<string, unknown>, { status });
  }),
];
