import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ClipboardList, Star, Target, Trophy } from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { useRefreshOnReturn } from '@hooks/useRefreshOnReturn';
import { makeStyles } from '@theme';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Screen,
  Skeleton,
  Text,
} from '@ui';
import { learnPathApi } from '../../api/learnPath.api';
import { ComebackCard } from '../../components/ComebackCard';
import { LearnXpCard } from '../../components/LearnXpCard';
import { LinkCard } from '../../components/LinkCard';
import { SectionTitle } from '../../components/SectionTitle';
import { SkillLevels } from '../../components/SkillLevels';
import { SkillTabs } from '../../components/SkillTabs';

type LearnParams = { skillId?: string; levelId?: string } | undefined;

const toId = (v?: string) => Number(v) || null;

/**
 * Learn tab (web "Learn", /lp/*): the student's skills, the open skill's levels
 * and the open level's exercises, then Learn XP. The title is in the tab header.
 */
export function LearnScreen() {
  const styles = useStyles();
  const navigation = useNavigation();
  const params = useRoute().params as LearnParams;
  const q = useAsyncData(() => learnPathApi.skills());
  /** bumped on refresh: the skill and the level load again */
  const [version, setVersion] = useState(0);
  const [skillId, setSkillId] = useState(toId(params?.skillId));
  const [levelId, setLevelId] = useState(toId(params?.levelId));

  // Today → skill card, or a link: open that skill
  useEffect(() => {
    if (!params?.skillId) return;
    setSkillId(toId(params.skillId));
    setLevelId(toId(params.levelId));
  }, [params]);

  const refresh = () => {
    q.refresh();
    setVersion(v => v + 1);
  };
  // back from an exercise: its level may be done now
  useRefreshOnReturn(refresh, 'learn');

  let body;
  if (q.loading) {
    body = (
      <View style={styles.gap} testID="learn.loading">
        <Skeleton height={58} radius={12} />
        <Skeleton height={220} radius={16} />
        <Skeleton height={240} radius={16} />
      </View>
    );
  } else if (!q.data) {
    body = (
      <Card>
        <ErrorState
          title="Couldn't load your skills"
          message={q.error ?? 'Check your connection and try again.'}
          onRetry={q.retry}
          testID="learn.error"
        />
      </Card>
    );
  } else {
    const { paths, home } = q.data;
    const wanted = skillId ?? home?.currentSubject?.pathId;
    const skill =
      paths.find(p => p.id === wanted) ??
      paths.find(p => p.isAssigned) ??
      paths[0];
    body = (
      <View style={styles.gap}>
        {home?.comeback ? <ComebackCard comeback={home.comeback} /> : null}
        {skill ? (
          <View>
            <SkillTabs
              skills={paths}
              selectedId={skill.id}
              onSelect={id => {
                setSkillId(id);
                setLevelId(null);
              }}
            />
            <SkillLevels
              key={skill.id}
              skill={skill}
              levelId={levelId}
              onLevel={setLevelId}
              version={version}
              onOpenExercise={e =>
                navigation.navigate('LearnExercise', {
                  exerciseId: String(e.id),
                  pathId: skill.id,
                })
              }
              onPractise={() =>
                navigation.navigate('Main', {
                  screen: 'PracticeTab',
                  params: { tab: 'all', skillId: String(skill.id) },
                })
              }
            />
          </View>
        ) : (
          <Card>
            <EmptyState
              icon={Target}
              title="No skills yet"
              message="Your campus has not given your class any skills yet. They show here as soon as it does."
              testID="learn.empty"
            />
          </Card>
        )}
        {home ? (
          <View>
            <SectionTitle title="Your XP" />
            <LearnXpCard home={home} />
          </View>
        ) : null}
        <View style={styles.links}>
          <Button
            label="Leaderboard"
            icon={Trophy}
            variant="outline"
            size="sm"
            onPress={() => openXp('board')}
            testID="learn.leaderboard"
          />
          <Button
            label="XP history"
            icon={Star}
            variant="outline"
            size="sm"
            onPress={() => openXp('xp')}
            testID="learn.xpHistory"
          />
        </View>
      </View>
    );
  }

  function openXp(tab: 'board' | 'xp') {
    navigation.navigate('Main', {
      screen: 'LearnTab',
      params: { screen: 'LearnXp', params: { tab } },
    });
  }

  return (
    <Screen
      edges={[]}
      refreshing={q.refreshing}
      onRefresh={q.data ? refresh : undefined}
      contentStyle={styles.content}
      testID="learn.screen"
    >
      <Text variant="body" color="textSecondary">
        Pick a skill and finish its levels one by one. Each level has its own
        exercises.
      </Text>
      {body}
      {/* the way in to Assessments from this tab */}
      <LinkCard
        icon={ClipboardList}
        title="Assessments"
        text="Checkpoints, semester assessments and level tests."
        onPress={() => navigation.navigate('Assessments')}
        testID="learn.assessments"
      />
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: 14, paddingBottom: t.space.xxl, gap: 14 },
  gap: { gap: 14 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm },
}));
