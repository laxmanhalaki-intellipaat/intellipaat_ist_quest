import React from 'react';
import { ScrollView } from 'react-native';
import { makeStyles } from '@theme';
import { Text, Touchable } from '@ui';
import type { Skill } from '../../models/skills.types';
import { levelLabel } from '../../utils/levels';

type Props = {
  skills: Skill[];
  selectedId: string;
  onSelect: (id: string) => void;
};

/** One pill per skill. Scrolls sideways. */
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
            <Text
              variant="tab"
              color={on ? 'primary' : 'textBody'}
              numberOfLines={1}
            >
              {s.fullName}
            </Text>
          </Touchable>
        );
      })}
    </ScrollView>
  );
}

const useStyles = makeStyles(t => ({
  scroll: { marginHorizontal: -t.layout.screenPaddingX },
  row: { gap: t.space.sm, paddingHorizontal: t.layout.screenPaddingX },
  tab: {
    height: 34,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: t.radii.pill,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  tabOn: {
    borderColor: t.colors.primaryBorder,
    backgroundColor: t.colors.primarySoft,
  },
}));
