import React from 'react';
import { Target } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import {
  Button,
  Card,
  ErrorState,
  LinkButton,
  Screen,
  Skeleton,
  Text,
} from '@ui';
import { ComingUpCard } from '../../components/ComingUpCard';
import { ContinueCard } from '../../components/ContinueCard';
import { MentorNoteCard } from '../../components/MentorNoteCard';
import { PlanCard } from '../../components/PlanCard';
import { SkillCard } from '../../components/SkillCard';
import { StreakCard } from '../../components/StreakCard';
import { WeeklyGoalCard } from '../../components/WeeklyGoalCard';
import { useToday } from '../../hooks/useToday';
import { useTodayNavigation } from '../../hooks/useTodayNavigation';

/**
 * Today (prototype `today`): answers "what should I do now?" — the plan,
 * streak, weekly goal, the saved draft, skills, what's coming up and the
 * latest mentor note.
 */
export function TodayScreen() {
  const styles = useStyles();
  const t = useToday();
  const go = useTodayNavigation();

  let body;
  if (t.loading) {
    body = (
      <View style={styles.gap} testID="today.loading">
        <Skeleton height={44} width="70%" />
        <Skeleton height={420} radius={16} />
        <Skeleton height={190} radius={16} />
        <Skeleton height={110} radius={16} />
      </View>
    );
  } else if (t.failed || !t.today) {
    body = (
      <Card>
        <ErrorState
          title="Couldn't load your plan"
          message={t.error ?? 'Check your connection and try again.'}
          onRetry={t.retry}
          testID="today.error"
        />
      </Card>
    );
  } else {
    const d = t.today;
    body = (
      <View style={styles.gap}>
        <View style={styles.greet}>
          <View>
            <Text variant="body" color="textSecondary">
              {d.dateLabel}
            </Text>
            <Text
              variant="display"
              style={styles.h1}
              accessibilityRole="header"
              testID="today.welcome"
            >
              Welcome {d.fullName} 👋
            </Text>
          </View>
          <Button
            label="My skills"
            icon={Target}
            variant="outline"
            size="sm"
            onPress={() => go({ kind: 'learn' })}
            testID="today.goals"
          />
        </View>

        <PlanCard
          plan={d.plan}
          onToggle={t.toggleStep}
          onAction={s => go(s.action.target)}
        />
        <StreakCard streak={d.streak} />
        {d.weeklyGoal ? (
          <WeeklyGoalCard
            goal={d.weeklyGoal}
            onFindProblem={() => go({ kind: 'practice', tab: 'all' })}
          />
        ) : null}

        {d.continueItem ? (
          <ContinueCard
            item={d.continueItem}
            onResume={() =>
              go({ kind: 'problem', problemId: d.continueItem!.problemId })
            }
          />
        ) : null}

        {d.skills.length > 0 ? (
          <>
            <View style={styles.sec}>
              <Text
                variant="headline"
                accessibilityRole="header"
                style={styles.flex}
              >
                Your skills
              </Text>
              <LinkButton
                label="See all"
                chevron
                onPress={() => go({ kind: 'learn' })}
                testID="today.skills.all"
              />
            </View>
            {d.skills.map(s => (
              <SkillCard
                key={s.id}
                skill={s}
                onPress={() => go({ kind: 'learn', skillId: s.id })}
              />
            ))}
          </>
        ) : null}

        <ComingUpCard
          items={d.comingUp}
          onAction={item => go(item.action.target)}
          onSeeAll={() => go({ kind: 'programs' })}
        />

        {d.mentorNote ? (
          <MentorNoteCard
            note={d.mentorNote}
            onReply={() => go({ kind: 'mentor' })}
            onMarkRead={t.readNote}
          />
        ) : null}
      </View>
    );
  }

  return (
    <Screen
      edges={[]}
      refreshing={t.refreshing}
      onRefresh={t.today ? t.refresh : undefined}
      contentStyle={styles.content}
      testID="today.screen"
    >
      <View>{body}</View>
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  content: { paddingTop: 25, paddingBottom: t.space.xxl },
  // prototype: cards 18 apart, greeting 22 above the plan
  gap: { gap: 18 },
  // the prototype puts the goals button beside the greeting, which wraps the name
  // to 3 lines at phone width; stacked so "Welcome <full name>" keeps the full width
  greet: {
    alignItems: 'flex-start',
    gap: t.space.md,
    marginBottom: t.space.xs,
  },
  h1: { color: t.colors.textPrimary },
  sec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: -t.space.xs,
  },
  flex: { flex: 1 },
}));
