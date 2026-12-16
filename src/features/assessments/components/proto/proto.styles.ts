import { makeStyles } from '@theme';

/**
 * Prototype (docs/IST-Quest-Platform-v6.html) measurements that differ from the shared
 * @ui defaults: card radius 10 + purple-tinted shadow, `.sm` 14 / `.xs` 13 text,
 * `h2` 20 and `h3` 16 medium. Feature-local on purpose (shared components stay unchanged).
 */
export const useProto = makeStyles(t => ({
  /** `.card` */
  card: {
    borderRadius: t.radii.lg,
    boxShadow: t.isDark ? undefined : '0px 3px 15px rgba(84, 48, 255, 0.10)',
  },
  /** `.card .card`: nested cards are flat with a border */
  inner: {
    borderRadius: t.radii.lg,
    borderWidth: 1,
    borderColor: t.colors.border,
    boxShadow: undefined,
  },
  /** `.sec`: section header row, 14 below */
  sec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  /** `.list > *` row divider */
  divider: { borderTopWidth: 1, borderTopColor: t.colors.border },
  /** `.help.*`: left-border note (no fill, icon hidden) */
  help: {
    borderLeftWidth: 3,
    paddingLeft: 14,
    paddingVertical: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  helpPu: { borderLeftColor: t.colors.secondary },
  helpGr: { borderLeftColor: t.colors.success },
  helpAm: { borderLeftColor: t.colors.warning },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  sp: { flex: 1 },
}));
