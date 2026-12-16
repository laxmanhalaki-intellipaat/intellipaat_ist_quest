/**
 * Local building blocks that reproduce the prototype's Code Lab styles
 * (docs/IST-Quest-Platform-v6.html: .tag .btn .x .qcard .lbl .dkb .grb .fld
 * .sumb .tc .rtab .link), px → dp 1:1, colours mapped to theme tokens.
 */
import React, { type ReactNode } from 'react';
import { Check, Lock, X, type LucideIcon } from 'lucide-react-native';
import {
  ActivityIndicator,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text, Touchable } from '@ui';

/**
 * `.tag` — 22 high grey pill, 9 side padding, 12 icon, 11.5 / 600
 * (@ui Chip is 24 high with 10 padding and a 15 icon).
 */
export function Tag({
  label,
  icon: Icon,
}: {
  label: string;
  icon?: LucideIcon;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.tag}>
      {Icon ? <Icon size={12} color={colors.textBody} /> : null}
      <Text variant="chip" color="textBody">
        {label}
      </Text>
    </View>
  );
}

export type BtnVariant = 'p' | 'g';

/**
 * `.btn` with an icon — 40 high (sm 32), radius 10 (sm 8), `.rbar .btn` pads
 * 14, icon 16 (sm 14). @ui Button draws its icon at 18, so buttons with an icon
 * stay local; plain ones use @ui Button.
 */
export function Btn({
  label,
  onPress,
  variant = 'g',
  size = 'md',
  icon: Icon,
  iconSize,
  trailingIcon: Trailing,
  loading,
  style,
  testID,
}: {
  label: string;
  onPress?: () => void;
  variant?: BtnVariant;
  size?: 'md' | 'sm';
  icon?: LucideIcon;
  /** default 16 (sm 14); Run uses 14 */
  iconSize?: number;
  trailingIcon?: LucideIcon;
  /** spinner + label (Submit → "Checking") */
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const fg = variant === 'p' ? colors.onPrimary : colors.textPrimary;
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: !!loading }}
      style={[
        styles.btn,
        size === 'sm' && styles.btnSm,
        styles[`btn_${variant}`],
        style,
      ]}
      testID={testID}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} style={styles.spin} />
      ) : Icon ? (
        <Icon size={iconSize ?? (size === 'sm' ? 14 : 16)} color={fg} />
      ) : null}
      <Text
        style={[
          styles.btnText,
          size === 'sm' && styles.btnTextSm,
          { color: fg },
        ]}
      >
        {label}
      </Text>
      {Trailing ? <Trailing size={14} color={fg} /> : null}
    </Touchable>
  );
}

/** `.x` — 40 square icon button with a hairline border. */
export function XButton({
  icon: Icon,
  label,
  onPress,
  testID,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.x}
      testID={testID}
    >
      <Icon size={18} color={colors.textPrimary} />
    </Touchable>
  );
}

/** `.qcard` with its uppercase `h4`. */
export function QCard({
  title,
  children,
  testID,
}: {
  title: string;
  children: ReactNode;
  testID?: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.qcard} testID={testID}>
      <Text style={styles.h4}>{title.toUpperCase()}</Text>
      {children}
    </View>
  );
}

/** `.lbl` — 12 / 700 uppercase muted label. */
export function Lbl({
  children,
  style,
}: {
  children: string;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useStyles();
  return (
    <View style={style}>
      <Text style={styles.lbl}>{children.toUpperCase()}</Text>
    </View>
  );
}

/** `.dkb` dark box · `.grb` green expected box · `.fld` field (bad = red). */
export function Box({
  value,
  kind,
  testID,
}: {
  value: string;
  kind: 'dkb' | 'grb' | 'fld' | 'fldBad';
  testID?: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles[kind]} testID={testID}>
      <Text style={[styles.boxText, styles[`${kind}Text`]]}>{value}</Text>
    </View>
  );
}

/** `.sumb` — result summary line (ok green · no red · wt neutral with spinner). */
export function Sumb({
  tone,
  title,
  sub,
  testID,
}: {
  tone: 'ok' | 'no' | 'wt';
  title: string;
  sub?: string;
  testID?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={[styles.sumb, styles[`sumb_${tone}`]]} testID={testID}>
      {tone === 'wt' ? (
        <ActivityIndicator size="small" color={colors.secondary} />
      ) : null}
      <Text style={[styles.sumbTitle, styles[`sumbText_${tone}`]]}>
        {title}
      </Text>
      {sub ? (
        <Text style={[styles.sumbSub, styles[`sumbText_${tone}`]]}>{sub}</Text>
      ) : null}
    </View>
  );
}

/** `.tc` — test case card: grey header (title · Hidden · verdict) + optional body. */
export function Tc({
  title,
  hidden,
  status,
  children,
  testID,
}: {
  title: string;
  hidden?: boolean;
  status?: { label: string; tone: 'ok' | 'not' | 'mut' };
  children?: ReactNode;
  testID?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const tone = status?.tone;
  const Icon = tone === 'ok' ? Check : tone === 'not' ? X : null;
  const color =
    tone === 'ok'
      ? colors.success
      : tone === 'not'
      ? colors.danger
      : colors.textSecondary;
  return (
    <View style={styles.tc} testID={testID}>
      <View style={styles.tch}>
        <Text style={styles.tchTitle}>{title}</Text>
        {hidden ? (
          <View style={styles.hidden}>
            <Lock size={12} color={colors.textSecondary} />
            <Text style={styles.xsMut}>Hidden</Text>
          </View>
        ) : null}
        <View style={styles.flex} />
        {status ? (
          <View style={styles.verdict}>
            {Icon ? <Icon size={14} color={color} /> : null}
            <Text
              style={[
                tone === 'mut' ? styles.xsMut : styles.verdictText,
                { color },
              ]}
            >
              {status.label}
            </Text>
          </View>
        ) : null}
      </View>
      {children ? <View style={styles.tcb}>{children}</View> : null}
    </View>
  );
}

/** `.rtab` — plain result table. */
export function ResultTable({
  columns,
  rows,
  testID,
}: {
  columns: string[];
  rows: string[][];
  testID?: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.rtab} testID={testID}>
      <View style={styles.tr}>
        {columns.map(c => (
          <Text key={c} style={[styles.td, styles.th]}>
            {c}
          </Text>
        ))}
      </View>
      {rows.map((r, i) => (
        <View key={i} style={styles.tr}>
          {r.map((v, j) => (
            <Text key={j} style={styles.td}>
              {v}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  flex: { flex: 1 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 22,
    paddingHorizontal: 9,
    borderRadius: 20,
    backgroundColor: t.colors.surfaceMuted,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  btnSm: { height: 32, paddingHorizontal: 14, borderRadius: 8 },
  btn_p: { backgroundColor: t.colors.primary, borderColor: t.colors.primary },
  btn_g: {
    backgroundColor: t.colors.surface,
    borderColor: t.colors.borderStrong,
  },
  btnText: { ...t.typography.button },
  btnTextSm: { ...t.typography.label },
  spin: { transform: [{ scale: 0.8 }] },
  x: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qcard: {
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: t.radii.lg,
    paddingVertical: t.layout.cardPaddingY,
    paddingHorizontal: t.layout.cardPaddingX,
    marginTop: 16,
    backgroundColor: t.colors.background,
  },
  h4: {
    ...t.typography.overline,
    letterSpacing: 0.52,
    color: t.colors.textPrimary,
    marginBottom: 10,
  },
  lbl: {
    ...t.typography.overline,
    letterSpacing: 0.36,
    color: t.colors.textSecondary,
    marginBottom: 6,
  },
  // prototype .dkb / .grb use the body font (Roboto 15 / 22.5), not mono
  boxText: { ...t.typography.bodyLarge },
  dkb: {
    backgroundColor: '#14183A', // prototype .dkb (computed), no theme token
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  dkbText: { color: t.colors.onPrimary },
  grb: {
    backgroundColor: t.colors.successSoft,
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.3)', // prototype .grb: green at 30 %
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  grbText: { ...t.typography.subtitle, color: t.colors.success },
  fld: {
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: t.colors.background,
    marginBottom: 6,
  },
  fldText: { ...t.typography.bodyLarge, color: t.colors.textPrimary },
  fldBad: {
    borderWidth: 1,
    borderColor: t.colors.danger,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: t.colors.background,
    marginBottom: 6,
  },
  fldBadText: { ...t.typography.bodyLarge, color: t.colors.danger },
  sumb: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: 12,
    rowGap: 2,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  sumb_ok: {
    backgroundColor: t.colors.successSoft,
    borderColor: t.colors.successBorder,
  },
  sumb_no: {
    backgroundColor: t.colors.dangerSoft,
    borderColor: t.colors.dangerBorder,
  },
  sumb_wt: { alignItems: 'center' },
  sumbTitle: { ...t.typography.subtitle },
  sumbSub: { ...t.typography.body, opacity: 0.85 },
  sumbText_ok: { color: t.colors.success },
  sumbText_no: { color: t.colors.danger },
  sumbText_wt: { color: t.colors.textPrimary },
  tc: {
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: t.radii.lg,
    marginTop: 12,
    overflow: 'hidden',
  },
  tch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    backgroundColor: t.colors.surfaceMuted,
  },
  tchTitle: {
    ...t.typography.cardTitle,
    color: t.colors.textPrimary,
  },
  hidden: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  xsMut: { ...t.typography.caption, color: t.colors.textSecondary },
  verdict: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verdictText: { ...t.typography.bodyStrong },
  tcb: { paddingVertical: 12, paddingHorizontal: 14, gap: 6 },
  rtab: { marginVertical: 6 },
  tr: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: t.colors.border,
  },
  td: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 10,
    ...t.typography.caption,
    color: t.colors.textPrimary,
  },
  th: { ...t.typography.captionStrong, color: t.colors.textSecondary },
}));
