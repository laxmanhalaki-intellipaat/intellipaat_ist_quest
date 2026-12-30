import React from 'react';
import { ScrollView } from 'react-native';
import { makeStyles } from '@theme';
import { Text, Touchable } from '@ui';
import { pathStatus } from '../../api/learnPath.mappers';
import type { LpPath } from '../../models/learnPath.types';

type Props = {
  skills: LpPath[];
  selectedId: number;
  onSelect: (id: number) => void;
};

/** One tab per skill: name and how far the student is. Scrolls sideways. */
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
        const status = pathStatus(s);
        return (
          <Touchable
            key={s.id}
            onPress={() => onSelect(s.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${s.name}, ${status}`}
            style={[styles.tab, on && styles.tabOn]}
            testID={`learn.skillTab.${s.id}`}
          >
            <Text
              variant="tab"
              color={on ? 'primary' : 'textBody'}
              numberOfLines={1}
            >
              {s.name}
            </Text>
            <Text variant="caption" color="textSecondary" numberOfLines={1}>
              {status}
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
    justifyContent: 'center',
    gap: 2,
    paddingVertical: t.space.sm,
    paddingHorizontal: 14,
    borderRadius: t.radii.lg,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  tabOn: {
    borderColor: t.colors.primaryBorder,
    backgroundColor: t.colors.primarySoft,
  },
}));
