/**
 * Prototype pieces @ui has no exact match for
 * (docs/IST-Quest-Platform-v6.html: .tag .chips .help .empty).
 * Buttons, cards and page tabs come from @ui.
 */
import React, { type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text, Touchable } from '@ui';
import type { Difficulty, StatusTone } from '../../models/practice.types';

export type TagTone = 'plain' | 'or' | 'pu' | 'gr' | 'rd' | 'am';

const TAG: Record<TagTone, { bg: ColorToken; fg: ColorToken }> = {
  plain: { bg: 'surfaceMuted', fg: 'textBody' },
  or: { bg: 'warningSoft', fg: 'primary' },
  pu: { bg: 'secondarySoft', fg: 'secondary' },
  gr: { bg: 'successSoft', fg: 'success' },
  rd: { bg: 'dangerSoft', fg: 'danger' },
  am: { bg: 'warningSoft', fg: 'warningText' },
};

/** the web's badge tones */
export const STATUS_TAG: Record<StatusTone, TagTone> = {
  success: 'gr',
  warning: 'am',
  danger: 'rd',
  brand: 'pu',
  neutral: 'plain',
};

export const DIFF_COLOR: Record<Difficulty, ColorToken> = {
  Easy: 'success',
  Medium: 'warningText',
  Hard: 'danger',
};

/**
 * Android can measure a label a fraction too narrow and wrap its last word out
 * of sight ("Wrong answer" showed as "Wrong"): a space gives it the room.
 */
const ROOM = Platform.OS === 'android' ? ' ' : '';

/**
 * `.tag` — 22 high pill, 9 side padding, 5 gap, 13 icon, 11.5 / 600
 * (@ui Chip is 24 high with 10 padding and a 15 icon).
 */
export function Tag({
  label,
  tone = 'plain',
  icon: Icon,
  style,
  testID,
}: {
  label: string;
  tone?: TagTone;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { bg, fg } = TAG[tone];
  return (
    <View
      style={[styles.tag, { backgroundColor: colors[bg] }, style]}
      testID={testID}
    >
      {Icon ? <Icon size={13} color={colors[fg]} /> : null}
      <Text variant="chip" color={fg}>
        {label}
        {ROOM}
      </Text>
    </View>
  );
}

/** `.chips` — 32 high, radius 8; selected = orange soft. */
export function ChoiceChips<K extends string>({
  options,
  active,
  onChange,
  testID,
}: {
  options: { key: K; label: string }[];
  active: K;
  onChange: (k: K) => void;
  testID?: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.chips} testID={testID}>
      {options.map(o => {
        const on = o.key === active;
        return (
          <Touchable
            key={o.key || 'any'}
            onPress={() => onChange(o.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[styles.chip, on && styles.chipOn]}
            testID={testID ? `${testID}.${o.key || 'any'}` : undefined}
          >
            <Text variant="label" color={on ? 'primary' : 'textBody'}>
              {o.label}
            </Text>
          </Touchable>
        );
      })}
    </View>
  );
}

/** `.help` — purple left rule, no icon. */
export function Help({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useStyles();
  return (
    <View style={[styles.help, style]}>
      <Text variant="body">{children}</Text>
    </View>
  );
}

/** `.empty` — centred icon, h3, muted line. */
export function Empty({
  icon: Icon,
  iconSize = 30,
  title,
  message,
  children,
  testID,
}: {
  icon: LucideIcon;
  iconSize?: number;
  title: string;
  message: string;
  children?: ReactNode;
  testID?: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.empty} testID={testID}>
      <Icon size={iconSize} color={colors.textSecondary} />
      <Text variant="title" align="center" style={styles.emptyTitle}>
        {title}
      </Text>
      <Text variant="body" color="textSecondary" align="center">
        {message}
      </Text>
      {children}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    height: 22,
    paddingHorizontal: 9,
    borderRadius: 20,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    justifyContent: 'center',
  },
  chipOn: {
    backgroundColor: t.colors.primarySoft,
    borderColor: t.colors.primaryBorder,
  },
  help: {
    borderLeftWidth: 3,
    borderLeftColor: t.colors.secondary,
    paddingVertical: 2,
    paddingLeft: 14,
  },
  empty: { paddingVertical: 40, paddingHorizontal: 20, alignItems: 'center' },
  emptyTitle: { marginTop: 12, marginBottom: 6 },
}));
