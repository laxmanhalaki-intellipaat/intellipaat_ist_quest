import React, { type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text } from '@ui';

export type BoxTone = { bg: string; fg: string };

type Row = { label: string; value: string | ReactNode };

type Props = {
  title: string;
  icon: LucideIcon;
  tone: BoxTone;
  /** right side of the header: a tag or link */
  right?: ReactNode;
  /** field rows; omit to pass custom children */
  rows?: Row[];
  /** hairlines between fields (the emergency box has none) */
  dividers?: boolean;
  children?: ReactNode;
  testID?: string;
};

/** Prototype `.pf-box`: icon tile + h3 header over a divider, then label-over-value fields. */
export function DetailsCard({
  title,
  icon: Icon,
  tone,
  right,
  rows,
  dividers = true,
  children,
  testID,
}: Props) {
  const styles = useStyles();
  return (
    <Card testID={testID}>
      <View style={styles.head}>
        <View style={[styles.icon, { backgroundColor: tone.bg }]}>
          <Icon size={17} color={tone.fg} />
        </View>
        <Text
          variant="cardTitle"
          accessibilityRole="header"
          style={styles.flex}
        >
          {title}
        </Text>
        {right}
      </View>
      {rows?.map((r, i) => (
        <Field
          key={r.label}
          label={r.label}
          value={r.value}
          divider={dividers && i < rows.length - 1}
        />
      ))}
      {children}
    </Card>
  );
}

/** `.pf-f`: 12.5 pt grey label over a 14 / 500 value. */
export function Field({
  label,
  value,
  divider,
}: {
  label: string;
  value: string | ReactNode;
  divider?: boolean;
}) {
  const styles = useStyles();
  return (
    <View
      style={[styles.field, divider && styles.divider]}
      accessible
      accessibilityLabel={
        typeof value === 'string' ? `${label}: ${value}` : label
      }
    >
      <Text color="textSecondary" style={styles.label}>
        {label}
      </Text>
      {typeof value === 'string' ? (
        <Text style={styles.value} selectable>
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}

/** Icon tile colours of the prototype (`.pf-bi.or/.pu/.bl/.rd`). */
export function useBoxTones() {
  const { colors } = useTheme();
  return {
    or: { bg: colors.primarySoft, fg: colors.primary },
    pu: { bg: colors.secondarySoft, fg: colors.secondary },
    bl: { bg: '#EEF4FF', fg: '#3B6FD8' }, // prototype computed (no theme token)
    rd: { bg: colors.dangerSoft, fg: colors.danger },
  };
}

const useStyles = makeStyles(t => ({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingBottom: t.space.lg,
    marginBottom: t.space.xs,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.divider,
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: t.radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  field: { gap: 5, paddingVertical: 14 },
  divider: { borderBottomWidth: 1, borderBottomColor: t.colors.divider },
  label: { ...t.typography.caption },
  value: { ...t.typography.bodyStrong, color: t.colors.textPrimary },
}));
