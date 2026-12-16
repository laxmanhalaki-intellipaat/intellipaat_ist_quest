import type { IstEnvelope, IstModule } from './istTypes';

/**
 * Fixture routing for the IST APIs, shared by the dev mock (axios-mock-adapter)
 * and Jest (MSW). Each feature exports a route table from its __mocks__.
 */

export type IstFields = Record<string, string>;

/** Return plain data for success, or istFail(...) for an error envelope. */
export type IstMockHandler = (fields: IstFields) => unknown;

/** Keyed by "<module>.<type>", e.g. "ist_dashboard.getDashboard". */
export type IstMockRoutes = Partial<
  Record<`${IstModule}.${string}`, IstMockHandler>
>;

const FAIL = Symbol('istFail');

type Failure = {
  [FAIL]: true;
  statusCode: number;
  message: string;
  data: unknown;
};

export function istFail(
  statusCode: number,
  message: string,
  data: unknown = null,
): Failure {
  return { [FAIL]: true, statusCode, message, data };
}

function isFailure(value: unknown): value is Failure {
  return !!value && typeof value === 'object' && FAIL in value;
}

export function istEnvelope(
  result: unknown,
  message = 'Success.',
): IstEnvelope<unknown> {
  if (isFailure(result)) {
    return {
      status: '0',
      status_code: result.statusCode,
      message: result.message,
      data: result.data,
    };
  }
  return { status: '1', status_code: 200, message, data: result };
}

type RNFormData = {
  getParts?: () => { fieldName: string; string?: string }[];
};

/** x-www-form-urlencoded string, or an RN multipart FormData (text parts only). */
export function parseForm(body: unknown): IstFields {
  const fields: IstFields = {};
  if (!body) return fields;
  if (typeof body !== 'string') {
    for (const p of (body as RNFormData).getParts?.() ?? []) {
      if (typeof p.string === 'string') fields[p.fieldName] = p.string;
    }
    return fields;
  }
  for (const pair of body.split('&')) {
    if (!pair) continue;
    const [k, ...rest] = pair.split('=');
    const decode = (s: string) => decodeURIComponent(s.replace(/\+/g, ' '));
    fields[decode(k)] = decode(rest.join('='));
  }
  return fields;
}

/** "…/V1/ist_user.php?type=getProfile" → { module, type } */
export function parseIstUrl(
  url: string,
): { module: IstModule; type: string } | null {
  const match = /V1\/([a-z_]+)\.php\?(?:.*&)?type=([A-Za-z]+)/.exec(url);
  return match ? { module: match[1] as IstModule, type: match[2] } : null;
}

/**
 * Runs the matching route. Returns [httpStatus, envelope]; an unknown type gets
 * the server's "400 Please select valid type." envelope.
 */
export function resolveIstMock(
  routes: IstMockRoutes,
  url: string,
  body: unknown,
): [number, IstEnvelope<unknown>] {
  const target = parseIstUrl(url);
  const handler = target ? routes[`${target.module}.${target.type}`] : null;
  if (!handler) {
    return [200, istEnvelope(istFail(400, 'Please select valid type.'))];
  }
  return [200, istEnvelope(handler(parseForm(body)))];
}
