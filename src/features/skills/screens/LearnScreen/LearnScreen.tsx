import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ClipboardList, Target } from 'lucide-react-native';
import { View } from 'react-native';
import { LearnPathCard } from '@features/learnPath';
import { LMS_PAGES, openLms } from '@services/links/openLms';
import { makeStyles } from '@theme';
import { Card, EmptyState, ErrorState, Screen, Skeleton, Text } from '@ui';
import { GatesCard } from '../../components/GatesCard';
import { LevelStepper } from '../../components/LevelStepper';
import { LinkCard } from '../../components/LinkCard';
import { NextStepCard } from '../../components/NextStepCard';
import { SectionTitle } from '../../components/SectionTitle';
import { SkillSummaryCard } from '../../components/SkillSummaryCard';
import { SkillTabs } from '../../components/SkillTabs';
import { TopicsCard } from '../../components/TopicsCard';
import { useSkills } from '../../hooks/useSkills';
import {
  currentLevel,
  defaultSelected,
  levelLabel,
  nextStep,
  topicRows,
} from '../../utils/levels';

type LearnParams = { skillId?: string } | undefined;

/**
 * Learn tab (prototype `learn`, laid out from its Figma): each skill has 6 levels.
 * Skill pills, summary, next step, level path, the level's topics and the steps
 * that verify it. The page title is in the tab header.
 */
export function LearnScreen() {
  const styles = useStyles();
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
      <View>
        <SkillTabs
          skills={skills}
          selectedId={skill.id}
          onSelect={selectSkill}
        />
        <View style={styles.top}>
          <SkillSummaryCard skill={skill} />
          {goalReached ? (
            <View style={styles.reached} testID="learn.goalReached">
              <Text variant="body" style={styles.flex}>
                <Text variant="bodyStrong">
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
        </View>
        <SectionTitle title="Level path" />
        <LevelStepper skill={skill} selected={selected} onSelect={setLevel} />
        {selected === cur ? (
          <>
            <SectionTitle title={`Topics in L${selected}`} />
            <TopicsCard
              rows={topicRows(skill)}
              onPractise={row => practise(row.practiceProblemId)}
              onStudy={() =>
                openLms(LMS_PAGES.lesson(`${skill.fullName} L${selected}`))
              }
            />
            {skill.steps.length ? (
              <>
                <SectionTitle title={`How to reach L${selected}`} />
                <GatesCard gates={skill.steps} />
              </>
            ) : null}
          </>
        ) : (
          // the server sends topics and steps only for the current level
          <>
            <SectionTitle title={levelLabel(selected, skill)} />
            <Card testID="learn.otherLevel">
              <Text variant="body" color="textSecondary">
                {selected < cur
                  ? 'You have verified this level.'
                  : `Its topics and steps show here once you verify L${
                      selected - 1
                    }.`}
              </Text>
            </Card>
          </>
        )}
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
      <Text variant="body" color="textSecondary">
        Each skill has 6 levels. Reach your semester goal one level at a time.
      </Text>
      {body}
      <LinkCard
        icon={Target}
        title="Not sure where you stand?"
        text="A short check suggests a starting level. It never changes a verified level."
        note={
          skill?.suggestedLevel
            ? `Find my level suggested L${skill.suggestedLevel} for ${skill.name}.`
            : null
        }
        onPress={() => navigation.navigate('Diagnostic')}
        testID="learn.findLevel"
      />
      {/* not in the Learn design: the only ways in from this tab */}
      <LinkCard
        icon={ClipboardList}
        title="Assessments"
        text="Checkpoints, semester assessments and level tests."
        onPress={() => navigation.navigate('Assessments')}
        testID="learn.assessments"
      />
      {/* learning path (web "LearnPath courses"); hidden when it can't load */}
      <LearnPathCard />
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: 14, paddingBottom: t.space.xxl, gap: 14 },
  gap: { gap: 14 },
  top: { gap: t.space.md, marginTop: 14 },
  flex: { flex: 1 },
  // .help.g: green rule on the left
  reached: {
    flexDirection: 'row',
    paddingVertical: 2,
    paddingLeft: 14,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.success,
  },
}));
