import React from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { typography } from '@theme';
import { Text } from '@ui';
import { P, type ProtoTone } from './proto';

const TONES: Record<ProtoTone | 'default', { bg: string; fg: string }> = {
  default: { bg: P.tagDefault, fg: P.ink2 },
  or: { bg: P.am2, fg: P.or },
  pu: { bg: P.pu2, fg: P.pu },
  gr: { bg: P.gr2, fg: P.gr },
  rd: { bg: P.rd2, fg: P.rd },
  am: { bg: P.am2, fg: P.am },
};

type Props = {
  label: string;
  tone?: ProtoTone | 'default';
  icon?: LucideIcon;
  testID?: string;
};

/** .tag: 22 high pill, 11.5/600. */
export function Tag({ label, tone = 'default', icon: Icon, testID }: Props) {
  const c = TONES[tone];
  return (
    <View style={[styles.tag, { backgroundColor: c.bg }]} testID={testID}>
      {Icon ? <Icon size={13} color={c.fg} strokeWidth={2.2} /> : null}
      <Text style={[styles.text, { color: c.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    height: 22,
    paddingHorizontal: 9,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
  },
  text: { ...typography.chip },
});
