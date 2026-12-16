import React from 'react';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

export type ListRowTone =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'info'
  | 'warning'
  | 'danger'
  | 'neutral';

const TONES: Record<ListRowTone, { bg: ColorToken; fg: ColorToken }> = {
  primary: { bg: 'primarySoft', fg: 'primary' },
  secondary: { bg: 'secondarySoft', fg: 'secondary' },
  success: { bg: 'successSoft', fg: 'success' },
  info: { bg: 'infoSoft', fg: 'info' },
  warning: { bg: 'warningSoft', fg: 'warningText' },
  danger: { bg: 'dangerSoft', fg: 'danger' },
  neutral: { bg: 'surfaceMuted', fg: 'textSecondary' },
};

type Props = {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  tone?: ListRowTone;
  onPress?: () => void;
  /** hairline under the row (between items) */
  divider?: boolean;
  testID?: string;
};

/** [tinted icon tile] Title / subtitle  › — help sheet options, settings rows. */
export function ListRow({
  title,
  subtitle,
  icon: Icon,
  tone = 'neutral',
  onPress,
  divider,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { bg, fg } = TONES[tone];
  return (
    <Touchable
      onPress={onPress}
      disabled={!onPress}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      style={[styles.row, divider && styles.divider]}
      testID={testID}
    >
      {Icon && (
        <View style={[styles.tile, { backgroundColor: colors[bg] }]}>
          <Icon size={20} color={colors[fg]} strokeWidth={2} />
        </View>
      )}
      <View style={styles.texts}>
        <Text variant="subtitle" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="textSecondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {onPress && <ChevronRight size={18} color={colors.textMuted} />}
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.lg - 2,
    paddingVertical: t.space.md + 2,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: t.colors.divider },
  tile: {
    width: 44,
    height: 44,
    borderRadius: t.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 2 },
}));
