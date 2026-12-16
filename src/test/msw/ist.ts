import { http, HttpResponse } from 'msw';
import {
  istEnvelope,
  parseForm,
  parseIstUrl,
  type IstMockHandler,
  type IstMockRoutes,
} from '@services/api/ist/istMock';
import type { IstModule } from '@services/api/ist/istTypes';

/**
 * MSW handler for IST routes. Requests whose type isn't in `routes` fall
 * through to the next handler (unhandled ones fail the test).
 */
export function istHandler(routes: IstMockRoutes) {
  return http.post('*/V1/:file', async ({ request }) => {
    const target = parseIstUrl(request.url);
    const route = target && routes[`${target.module}.${target.type}`];
    if (!route) return undefined;
    const multipart = request.headers
      .get('content-type')
      ?.includes('multipart/form-data');
    let fields: Record<string, string>;
    if (multipart) {
      // node's FormData (the RN typings don't list entries())
      const form = (await request.formData()) as unknown as {
        forEach: (cb: (v: unknown, k: string) => void) => void;
      };
      fields = {};
      form.forEach((v, k) => {
        fields[k] =
          typeof v === 'string' ? v : `[file ${(v as { name?: string }).name}]`;
      });
    } else {
      fields = parseForm(await request.text());
    }
    const result = route(fields);
    return HttpResponse.json(istEnvelope(result));
  });
}

/** Per-test override: server.use(istRoute('ist_user', 'getProfile', () => istFail(403, '…'))) */
export function istRoute(
  module: IstModule,
  type: string,
  handler: IstMockHandler,
) {
  return istHandler({ [`${module}.${type}`]: handler } as IstMockRoutes);
}

export { istEnvelope, istFail } from '@services/api/ist/istMock';
