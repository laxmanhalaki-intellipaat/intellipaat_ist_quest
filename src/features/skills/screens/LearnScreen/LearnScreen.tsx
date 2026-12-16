import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ClipboardList, Target } from 'lucide-react-native';
import { View } from 'react-native';
import { LearnPathCard } from '@features/learnPath';
import { LMS_PAGES, openLms } from '@services/links/openLms';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LinkButton,
  Screen,
  Skeleton,
  Text,
} from '@ui';
import { GatesCard } from '../../components/GatesCard';
import { GoalInfoCard } from '../../components/GoalInfoCard';
import { LevelProgressCard } from '../../components/LevelProgressCard';
import { LevelStepper } from '../../components/LevelStepper';
import { NextStepCard } from '../../components/NextStepCard';
import { SkillTabs } from '../../components/SkillTabs';
import { TopicsCard } from '../../components/TopicsCard';
import { UnlocksCard } from '../../components/UnlocksCard';
import { useSkills } from '../../hooks/useSkills';
import {
  currentLevel,
  defaultSelected,
  levelGates,
  nextStep,
  topicRows,
} from '../../utils/levels';

type LearnParams = { skillId?: string } | undefined;

/**
 * Learn tab (prototype `learn`): each skill has 6 levels; the stepper shows
 * where the student is, the next step, the level's topics and the 4 steps
 * that verify it.
 */
export function LearnScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const paramSkill = (route.params as LearnParams)?.skillId;
  const q = useSkills();
  const skills = q.data ?? [];

  const [skillId, setSkillId] = useState<string | undefined>(paramSkill);
  const [level, setLevel] = useState<number | null>(null);

  // Today → skill card: select it
  useEffect(() => {
    if (paramSkill) {
      setSkillId(paramSkill);
      setLevel(null);
    }
  }, [paramSkill]);

  const skill = skills.find(s => s.id === skillId) ?? skills[0];
  const selected = skill ? level ?? defaultSelected(skill) : 1;

  const selectSkill = (id: string) => {
    setSkillId(id);
    setLevel(null);
  };
  /**
   * Open an unsolved problem: the topic's own (a topic without one goes to the
   * Practice tab), or for the next step the skill's first; none → Practice.
   */
  const practise = (problemId?: string) => {
    if (!skill) return;
    const id = problemId ?? skill.practiceProblemId;
    if (!id) {
      navigation.navigate('Main', { screen: 'PracticeTab' });
      return;
    }
    navigation.navigate('CodeLab', { problemId: id });
  };
  const findLevel = () => navigation.navigate('Diagnostic');

  let body;
  if (q.loading) {
    body = (
      <View style={styles.gap} testID="learn.loading">
        <Skeleton height={58} radius={12} />
        <Skeleton height={140} radius={16} />
        <Skeleton height={160} radius={16} />
        <Skeleton height={300} radius={16} />
      </View>
    );
  } else if (q.failed) {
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
  } else if (!skill) {
    body = (
      <Card>
        <EmptyState
          icon={Target}
          title="No skills yet"
          message="Your academic team hasn't set skill goals for your class yet."
          testID="learn.empty"
        />
      </Card>
    );
  } else {
    const cur = currentLevel(skill);
    const step = nextStep(skill, selected);
    const goalReached = skill.level >= skill.goal && selected === cur;
    body = (
      <View style={styles.gap}>
        <SkillTabs
          skills={skills}
          selectedId={skill.id}
          onSelect={selectSkill}
        />
        <LevelStepper skill={skill} selected={selected} onSelect={setLevel} />
        {goalReached ? (
          <View style={styles.reached} testID="learn.goalReached">
            <Text variant="bodyLarge" style={styles.flex}>
              <Text variant="subtitle">
                You reached your semester goal for {skill.name}.
              </Text>{' '}
              Going further is optional and still earns XP.
            </Text>
          </View>
        ) : null}
        <NextStepCard
          step={step}
          currentLevel={cur}
          onPractise={() => practise()}
          onGoToCurrent={() => setLevel(null)}
        />
        <TopicsCard
          skill={skill}
          level={selected}
          locked={selected > cur}
          rows={topicRows(skill, selected)}
          onPractise={row => practise(row.practiceProblemId)}
          onStudy={() =>
            openLms(LMS_PAGES.lesson(`${skill.fullName} L${selected}`))
          }
        />
        <GatesCard level={selected} gates={levelGates(skill, selected)} />
        <LevelProgressCard skill={skill} />
        <GoalInfoCard skill={skill} />
        <UnlocksCard skill={skill} />
        <Card style={styles.check} testID="learn.findLevelCard">
          <View style={styles.checkIcon}>
            <Target size={20} color={colors.secondary} />
          </View>
          <View style={styles.flex}>
            <Text variant="bodyStrong">Not sure where you stand?</Text>
            <Text variant="body" color="textSecondary" style={styles.checkText}>
              A diagnostic check from your faculty suggests a starting level. It
              will not change your verified level.
            </Text>
            {skill.suggestedLevel ? (
              <Text
                variant="bodyStrong"
                style={styles.checkText}
                testID="learn.suggestedLevel"
              >
                {`Find my level suggested L${skill.suggestedLevel} for ${skill.name}.`}
              </Text>
            ) : null}
            <View style={styles.link}>
              <LinkButton
                label="Take the level check"
                chevron
                onPress={findLevel}
                testID="learn.takeCheck"
              />
            </View>
          </View>
        </Card>
      </View>
    );
  }

  return (
    <Screen
      edges={[]}
      refreshing={q.refreshing}
      onRefresh={q.data ? q.refresh : undefined}
      contentStyle={styles.content}
      testID="skills.learn.screen"
    >
      <View>
        {/* prototype .hd: title + intro on the left, actions bottom-right */}
        <View style={styles.hd}>
          <View style={styles.flex}>
            <Text variant="display" accessibilityRole="header">
              Learn
            </Text>
            <Text variant="body" color="textSecondary" style={styles.intro}>
              Each skill has 6 levels. Reach your semester goal one level at a
              time.
            </Text>
          </View>
          <View style={styles.actions}>
            <Button
              label="Find my level"
              icon={Target}
              variant="outline"
              onPress={findLevel}
              testID="learn.findLevel"
            />
            {/* not in the prototype header: the side menu that linked Assessments is now the tab bar */}
            <Button
              label="Assessments"
              icon={ClipboardList}
              variant="outline"
              onPress={() =>
                navigation.navigate('Main', {
                  screen: 'LearnTab',
                  params: { screen: 'Assessments' },
                })
              }
              testID="learn.assessments"
            />
          </View>
        </View>
        {/* learning path (web "LearnPath courses"); hidden when it can't load */}
        <LearnPathCard style={styles.pathCard} />
        {body}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: 25, paddingBottom: t.space.xxl },
  gap: { gap: 18 },
  flex: { flex: 1 },
  hd: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
    marginBottom: 22,
  },
  intro: { marginTop: 6 },
  pathCard: { marginBottom: 18 },
  actions: { gap: t.space.sm, alignItems: 'stretch' },
  // .help.g: green rule on the left, 15 pt text
  reached: {
    flexDirection: 'row',
    paddingVertical: 2,
    paddingLeft: 14,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.success,
  },
  check: { flexDirection: 'row', gap: 14 },
  checkIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.secondarySoft,
  },
  checkText: { marginTop: t.space.xs, marginBottom: 10 },
  link: { alignSelf: 'flex-start' },
}));
