import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Compass } from 'lucide-react-native';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, ProgressBar, Text } from '@ui';
import { learnPathApi } from '../../api/learnPath.api';

/**
 * Learn tab entry to the learning path: current subject, progress, level and
 * the next exercise. Loads its own data and stays hidden if it can't.
 */
export function LearnPathCard({ style }: { style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const q = useAsyncData(() => learnPathApi.home());
  const h = q.data;
  if (!h || (!h.currentSubject && !h.next)) return null;
  const cs = h.currentSubject;
  const pathId = cs?.pathId;
  const seePath = () =>
    navigation.navigate('Main', {
      screen: 'LearnTab',
      params: {
        screen: 'LearnPath',
        params: pathId ? { pathId } : undefined,
      },
    });
  const next = h.next;
  return (
    <Card style={style} testID="learnPathCard">
      <View style={styles.head}>
        <View style={styles.icon}>
          <Compass size={20} color={colors.secondary} />
        </View>
        <View style={styles.flex}>
          <Text variant="caption" color="textSecondary">
            Learning path
          </Text>
          <Text variant="subtitle" testID="learnPathCard.subject">
            {cs?.name ?? 'Your learning path'}
          </Text>
        </View>
        {cs ? (
          <Text variant="captionStrong" color="textSecondary">
            {`${cs.completed} of ${cs.total} done`}
          </Text>
        ) : null}
      </View>
      {cs ? (
        <ProgressBar
          value={cs.progress}
          width="100%"
          tone="secondary"
          accessibilityLabel={`${cs.name}: ${cs.completed} of ${cs.total} done`}
        />
      ) : null}
      <Text
        variant="caption"
        color="textSecondary"
        style={styles.meta}
        testID="learnPathCard.level"
      >
        {`Level ${h.level.number} · ${h.level.title} · ${h.totalXp} XP`}
      </Text>
      {next ? (
        <Text variant="body" numberOfLines={2} style={styles.meta}>
          {`Next: ${next.title}`}
        </Text>
      ) : null}
      <View style={styles.actions}>
        {next ? (
          <Button
            label="Continue"
            size="sm"
            onPress={() =>
              navigation.navigate('LearnExercise', {
                exerciseId: String(next.id),
                pathId,
              })
            }
            testID="learnPathCard.continue"
          />
        ) : null}
        <Button
          label="See path"
          size="sm"
          variant="outline"
          onPress={seePath}
          testID="learnPathCard.seePath"
        />
      </View>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  flex: { flex: 1 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    marginBottom: t.space.md,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.secondarySoft,
  },
  meta: { marginTop: t.space.sm },
  actions: { flexDirection: 'row', gap: t.space.sm, marginTop: t.space.md },
}));
