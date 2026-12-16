import React from 'react';
import { Check, ChevronRight, Clock, ShieldCheck } from 'lucide-react-native';
import { View } from 'react-native';
import { levelName } from '@features/today';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, Text, Touchable } from '@ui';
import type { ProgressOverview } from '../../models/progress.types';
import { LvDots } from '../LvDots';
import { Tag, useProto } from '../proto';

type Props = {
  data: ProgressOverview;
  onOpenPassport: () => void;
  onPractise: () => void;
  /** opens a Passport achievement (contribution rows) */
  onOpenAchievement?: (achievementId: string) => void;
};

/** Progress → Passport tab (prototype `passport4`). */
export function PassportPanel({
  data,
  onOpenPassport,
  onPractise,
  onOpenAchievement,
}: Props) {
  const styles = useStyles();
  const p = useProto();
  const { colors } = useTheme();
  const v = data.passport;
  return (
    <>
      <View style={[p.help, p.helpGr]}>
        <Text style={p.sp}>
          Only <Text style={styles.bold}>verified</Text> results go to your IST
          Passport: levels you passed, merged contributions your mentor checked,
          and final contest results. Practice, XP and badges stay in Quest.
        </Text>
      </View>

      {data.skills.map(s => (
        <Card key={s.id} testID={`progress.skill.${s.id}`}>
          <View style={p.row}>
            <Text variant="cardTitle" style={p.sp}>
              {s.name}
            </Text>
            {s.level > 0 ? (
              <Tag label="Verified" icon={ShieldCheck} tone="gr" />
            ) : (
              <Tag label="Not yet" />
            )}
          </View>
          <Text variant="stat" style={styles.level}>
            {s.level > 0 ? `L${s.level}` : 'None'}
          </Text>
          <Text variant="caption" color="textSecondary">
            {s.level > 0
              ? `${s.levelLabel ?? levelName(s.level)} · ${s.verifiedOn ?? ''}`
              : 'Pass L1 to add it'}
          </Text>
          <View style={styles.mt12}>
            <LvDots level={s.level} />
          </View>
        </Card>
      ))}

      <Card testID="progress.contributions">
        <View style={p.sec}>
          <Text variant="title" style={p.sp}>
            Contributions
          </Text>
          <Tag
            label={`${v.contributions.filter(c => !c.pending).length} verified`}
            tone="gr"
          />
        </View>
        {v.contributions.map((c, i) => {
          const body = (
            <>
              {c.pending ? (
                <Clock size={16} color={colors.warningText} />
              ) : (
                <Check size={16} color={colors.success} />
              )}
              <View style={p.sp}>
                <Text variant="cardTitle">{c.title}</Text>
                <Text variant="caption" color="textSecondary">
                  {c.detail}
                </Text>
              </View>
            </>
          );
          const id = c.achievementId;
          return id && onOpenAchievement ? (
            <Touchable
              key={c.id}
              onPress={() => onOpenAchievement(id)}
              accessibilityRole="button"
              accessibilityLabel={c.title}
              style={[styles.item, i > 0 && p.divider]}
              testID={`progress.contribution.${c.id}`}
            >
              {body}
              <ChevronRight size={16} color={colors.textSecondary} />
            </Touchable>
          ) : (
            <View
              key={c.id}
              style={[styles.item, i > 0 && p.divider]}
              testID={`progress.contribution.${c.id}`}
            >
              {body}
            </View>
          );
        })}
      </Card>

      <Card testID="progress.contests">
        <View style={p.sec}>
          <Text variant="title" style={p.sp}>
            Competition results
          </Text>
        </View>
        {v.contests.map((c, i) => (
          <View key={c.id} style={[styles.item, i > 0 && p.divider]}>
            {c.pending ? (
              <Clock size={16} color={colors.warningText} />
            ) : (
              <Check size={16} color={colors.success} />
            )}
            <View style={p.sp}>
              <Text variant="cardTitle">{c.title}</Text>
              <Text variant="caption" color="textSecondary">
                {c.detail}
              </Text>
            </View>
          </View>
        ))}
      </Card>

      <Card testID="progress.weak">
        <View style={p.sec}>
          <Text variant="title" style={p.sp}>
            Skills to work on
          </Text>
        </View>
        {data.weakTopics.map(w => (
          <View key={w.name} style={styles.weak}>
            <View style={p.row}>
              <Text variant="cardTitle" style={p.sp}>
                {w.name}
              </Text>
              <Text variant="caption" color="textSecondary">
                {w.skill}
              </Text>
            </View>
            <View
              style={styles.bar}
              accessibilityRole="progressbar"
              accessibilityLabel={`${w.name}: ${w.score} percent`}
            >
              <View style={[styles.fill, { width: `${w.score}%` }]} />
            </View>
          </View>
        ))}
        <Touchable
          onPress={onPractise}
          accessibilityRole="link"
          style={styles.link}
          testID="progress.weak.practise"
        >
          <Text variant="bodyStrong" color="secondary">
            Practise these
          </Text>
          <ChevronRight size={14} color={colors.secondary} />
        </Touchable>
      </Card>

      <Card style={styles.passport}>
        <View style={styles.ico}>
          <ShieldCheck size={20} color={colors.secondary} />
        </View>
        <View style={p.sp}>
          <Text variant="cardTitle">Your IST Passport</Text>
          <Text color="textSecondary">
            See your full verified record in one place, ready to share with
            recruiters.
          </Text>
        </View>
        <Button
          label="Open Passport"
          variant="outline"
          size="sm"
          onPress={onOpenPassport}
          testID="progress.passportCard.open"
        />
      </Card>
    </>
  );
}

const useStyles = makeStyles(t => ({
  bold: { ...t.typography.bodyStrong },
  level: { marginTop: 8, marginBottom: 4 },
  mt12: { marginTop: 11 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 9,
  },
  weak: { marginBottom: 12 },
  bar: {
    height: 8,
    borderRadius: 10,
    backgroundColor: t.colors.surfaceMuted,
    overflow: 'hidden',
    marginTop: 6,
  },
  fill: { height: '100%', borderRadius: 10, backgroundColor: t.colors.primary },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
  },
  passport: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  ico: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: t.colors.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
