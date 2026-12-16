import { buildAppConfigDto } from '../../__mocks__/appStatus.fixtures';
import { toAppConfig } from '../../api/appStatus.mappers';
import type { AppConfig } from '../../models/appStatus.types';
import { decide, serverNow } from '../decide';

const NOW = Date.parse('2026-11-25T23:00:00+05:30');

/** iOS current 45 / stable 42, Android current 47 / stable 40 */
function config(
  edit: (dto: ReturnType<typeof buildAppConfigDto>) => void = () => {},
): AppConfig {
  const dto = buildAppConfigDto();
  dto.platforms!.ios!.current = { version: '1.3.0', build: 45 };
  dto.platforms!.ios!.min_stable = { version: '1.2.0', build: 42 };
  dto.platforms!.android!.current = { version: '1.3.1', build: 47 };
  dto.platforms!.android!.min_stable = { version: '1.2.0', build: 40 };
  edit(dto);
  return toAppConfig(dto);
}

const ios = (build: number, userId: string | null = null) => ({
  platform: 'ios' as const,
  build,
  now: NOW,
  userId,
});
const android = (build: number) => ({
  ...ios(build),
  platform: 'android' as const,
});

describe('decide', () => {
  it('forces below min_stable, suggests below current, else nothing — per platform', () => {
    expect(decide(config(), ios(41)).kind).toBe('force');
    expect(decide(config(), ios(42)).kind).toBe('optional');
    expect(decide(config(), ios(45)).kind).toBe('none');
    // same build, different platform rules
    expect(decide(config(), android(41)).kind).toBe('optional');
    expect(decide(config(), android(39)).kind).toBe('force');
    expect(decide(config(), android(47)).kind).toBe('none');
  });

  it('never blocks on an unknown build (0)', () => {
    expect(decide(config(), ios(0)).kind).toBe('none');
  });

  it('shows maintenance only on its platform, inside its window, and lets testers through', () => {
    const c = config(dto => {
      dto.platforms!.android!.maintenance = {
        enabled: true,
        title: 'Back soon',
        message: null,
        starts_at: '2026-11-25T22:00:00+05:30',
        ends_at: '2026-11-26T01:00:00+05:30',
        bypass_user_ids: [446456],
      };
    });
    expect(decide(c, android(47))).toEqual({
      kind: 'maintenance',
      title: 'Back soon',
      message: null,
      endsAt: '2026-11-26T01:00:00+05:30',
    });
    expect(decide(c, ios(45)).kind).toBe('none'); // other platform
    expect(
      decide(c, {
        ...android(47),
        now: Date.parse('2026-11-25T21:59:00+05:30'),
      }).kind,
    ).toBe('none'); // not started
    expect(
      decide(c, {
        ...android(47),
        now: Date.parse('2026-11-26T01:00:00+05:30'),
      }).kind,
    ).toBe('none'); // ended
    expect(decide(c, { ...android(47), userId: '446456' }).kind).toBe('none'); // tester
  });

  it('maintenance wins over a force update; open-ended maintenance applies now', () => {
    const c = config(dto => {
      dto.platforms!.ios!.maintenance!.enabled = true;
    });
    expect(decide(c, ios(10)).kind).toBe('maintenance');
  });

  it("uses the server's clock plus time passed on the device", () => {
    const c = config();
    const server = Date.parse(c.serverTime);
    expect(serverNow(c, 1_000, 61_000)).toBe(server + 60_000);
  });
});
