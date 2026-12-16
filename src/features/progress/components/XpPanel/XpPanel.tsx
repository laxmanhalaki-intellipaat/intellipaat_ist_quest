import React from 'react';
import { Info, Zap } from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles, useTheme } from '@theme';
import { Card, Text, Touchable, toast } from '@ui';
import { progressApi } from '../../api/progress.api';
import type { RewardStatus } from '../../models/progress.types';
import { formatXp } from '../../utils/progress';
import { LRow } from '../LRow';
import { Tag, useProto, type TagTone } from '../proto';
import { TabBody } from '../TabBody';

const REWARD: Record<RewardStatus, { label: string; tone: TagTone }> = {
  recommended: { label: 'Waiting for approval', tone: 'am' },
  approved: { label: 'Approved', tone: 'pu' },
  fulfilled: { label: 'Received', tone: 'gr' },
  paid: { label: 'Paid', tone: 'gr' },
  rejected: { label: 'Not approved', tone: 'rd' },
  cancelled: { label: 'Cancelled', tone: 'plain' },
};

const RULES = [
  'Each XP entry shows the rule that paid it.',
  'The same problem pays XP once, the first time it is accepted.',
  'Mistakes are fixed with a visible correction, never silently.',
];
const NOTE =
  'XP measures engagement only. It has no money value and cannot be exchanged.';
const CAP_TIP =
  'Some rewards have a daily limit so XP stays fair for everyone.';

/** XP history tab (prototype `xp3`), from ist-core /rewards like the web. */
export function XpPanel() {
  const styles = useStyles();
  const p = useProto();
  const { colors } = useTheme();
  const xp = useAsyncData(() => progressApi.xpHistory());
  return (
    <TabBody
      state={xp}
      isEmpty={() => false}
      empty={{ icon: Zap, title: '', message: '' }}
      errorTitle="Couldn't load your XP history"
      testID="progress.xp"
    >
      {d => (
        <>
          <Card testID="progress.xp.summary">
            <View style={p.sec}>
              <Text variant="title" style={p.sp}>
                Your XP
              </Text>
              <Touchable
                onPress={() =>
                  toast.neutral(CAP_TIP, { placement: 'aboveTabBar' })
                }
                accessibilityRole="button"
                accessibilityLabel={CAP_TIP}
                style={styles.tip}
                testID="progress.xp.tip"
              >
                <Info size={16} color={colors.textSecondary} />
              </Touchable>
            </View>
            <View style={styles.stats}>
              {[
                { label: 'Total', v: d.summary.total },
                { label: 'This week', v: d.summary.week },
                { label: 'This month', v: d.summary.month },
              ].map(r => (
                <View
                  key={r.label}
                  style={styles.stat}
                  accessible
                  accessibilityLabel={`${r.label}: ${r.v} XP`}
                >
                  <Text variant="stat">{formatXp(r.v)}</Text>
                  <Text variant="caption" color="textSecondary">
                    {r.label}
                  </Text>
                </View>
              ))}
            </View>
            <Text variant="caption" color="textSecondary" style={styles.mt10}>
              This week counts Monday to Sunday, India time.
            </Text>
          </Card>
          <Card>
            <Text variant="title">How XP works</Text>
            <View style={styles.ul}>
              {[...RULES, d.note ?? NOTE].map(r => (
                <View key={r} style={styles.li}>
                  <Text color="textSecondary" style={styles.dot}>
                    •
                  </Text>
                  <Text color="textSecondary" style={p.sp}>
                    {r}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
          <Card testID="progress.xp.rewards">
            <View style={p.sec}>
              <Text variant="title" style={p.sp}>
                Prizes
              </Text>
              <Text variant="caption" color="textSecondary">
                Approved by IST staff
              </Text>
            </View>
            {d.rewards.length === 0 ? (
              <Text variant="body" color="textSecondary">
                No prizes yet. Prizes and recognition from your programmes
                appear here once approved.
              </Text>
            ) : (
              d.rewards.map((r, i) => (
                <LRow
                  key={r.id}
                  title={r.title}
                  subtitle={r.prize}
                  divider={i > 0}
                  right={
                    <Tag
                      label={REWARD[r.status].label}
                      tone={REWARD[r.status].tone}
                    />
                  }
                />
              ))
            )}
            <Text variant="caption" color="textSecondary" style={styles.mt10}>
              Prizes come from results, not from XP. Amounts are paid outside
              the app by the IST team.
            </Text>
          </Card>
          <Card testID="progress.xp.entries">
            <Text variant="title" style={styles.mb12}>
              XP history
            </Text>
            {d.entries.length === 0 ? (
              <Text variant="body" color="textSecondary">
                No XP yet. Solve problems and complete quests to earn XP.
              </Text>
            ) : (
              d.entries.map((e, i) => (
                <LRow
                  key={e.id}
                  title={e.title}
                  subtitle={[
                    e.date,
                    e.kindLabel,
                    e.reversed ? 'reversed' : null,
                    e.detail,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  divider={i > 0}
                  testID={`progress.xp.entry.${e.id}`}
                  right={
                    <Text
                      variant="bodyStrong"
                      color={e.amount >= 0 ? 'success' : 'danger'}
                    >
                      {formatXp(e.amount, true)} XP
                    </Text>
                  }
                />
              ))
            )}
            {d.totalEntries > d.entries.length ? (
              <Text variant="caption" color="textSecondary" style={styles.mt10}>
                Showing the latest {d.entries.length} of {d.totalEntries}. The
                full history is on the IST website.
              </Text>
            ) : null}
          </Card>
        </>
      )}
    </TabBody>
  );
}

const useStyles = makeStyles(() => ({
  tip: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mb12: { marginBottom: 12 },
  stats: { flexDirection: 'row', marginTop: 8 },
  stat: { flex: 1, gap: 2 },
  // ul: 18 indent, bullets hang in it
  ul: { marginTop: 8 },
  li: { flexDirection: 'row' },
  dot: { width: 18, paddingLeft: 4 },
  mt10: { marginTop: 10 },
}));
