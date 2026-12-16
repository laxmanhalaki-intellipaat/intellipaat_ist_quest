import { makeStyles } from '@theme';

/**
 * Prototype (docs/IST-Quest-Platform-v6.html) layout helpers with no @ui
 * equivalent: `.sec` header row, `.list` divider,
 * `.help` left-rule note, `.row`, `.sp`. Cards, text and tabs come from @ui
 * and the theme.
 */
export const useProto = makeStyles(t => ({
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
  helpGr: { borderLeftColor: t.colors.success },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  sp: { flex: 1 },
}));
