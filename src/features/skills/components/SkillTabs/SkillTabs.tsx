import React from 'react';
import { ScrollView, View } from 'react-native';
import { makeStyles } from '@theme';
import { Text, Touchable } from '@ui';
import type { Skill } from '../../models/skills.types';
import { levelLabel } from '../../utils/levels';

type Props = {
  skills: Skill[];
  selectedId: string;
  onSelect: (id: string) => void;
};

/** One tab per skill: colour, full name, level and goal. Scrolls sideways. */
export function SkillTabs({ skills, selectedId, onSelect }: Props) {
  const styles = useStyles();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.scroll}
      accessibilityRole="tablist"
      testID="learn.skillTabs"
    >
      {skills.map(s => {
        const on = s.id === selectedId;
        return (
          <Touchable
            key={s.id}
            onPress={() => onSelect(s.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${s.fullName}, ${levelLabel(
              s.level,
              s,
            )}, goal level ${s.goal}`}
            style={[styles.tab, on && styles.tabOn]}
            testID={`learn.skillTab.${s.id}`}
          >
            <View style={[styles.swatch, { backgroundColor: s.color }]} />
            <View>
              <Text variant="subtitle" numberOfLines={1}>
                {s.fullName}
              </Text>
              <Text variant="caption" color="textSecondary">
                {levelLabel(s.level, s)} · goal L{s.goal}
              </Text>
            </View>
          </Touchable>
        );
      })}
    </ScrollView>
  );
}

const useStyles = makeStyles(t => ({
  // prototype .sktabs: 10 apart, 20 below
  scroll: { marginHorizontal: -t.layout.screenPaddingX, marginBottom: 8 },
  row: { gap: 10, paddingHorizontal: t.layout.screenPaddingX },
  // .skt: white, 1px line border (purple when on), r14, 10/16/10/12 padding
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 56,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: t.space.lg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  tabOn: { borderColor: t.colors.secondary },
  swatch: { width: 12, height: 36, borderRadius: 6 },
}));
