import React, { useState } from 'react';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Link2,
  PenLine,
  ShieldCheck,
} from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { openLink, previewKind } from '@services/links/openLink';
import { openWebApp, passportWebUrl } from '@services/links/webApp';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  Touchable,
  toast,
} from '@ui';
import { progressApi } from '../../api/progress.api';
import { PButton, Tag, useProto, type TagTone } from '../../components/proto';
import type {
  AchievementDetail,
  AchievementStatus,
  Evidence,
} from '../../models/progress.types';

type Route = RouteProp<
  Record<'PassportAchievement', { achievementId: string }>,
  'PassportAchievement'
>;

const TONE: Record<AchievementStatus, TagTone> = {
  verified: 'gr',
  submitted: 'am',
  in_review: 'am',
  changes_requested: 'or',
  rejected: 'rd',
  revoked: 'rd',
  draft: 'plain',
};

/** One Passport achievement (web: Passport → achievement): details, evidence, reviews, history. */
export function AchievementScreen() {
  const styles = useStyles();
  const p = useProto();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { achievementId } = useRoute<Route>().params;
  const { data, loading, failed, error, retry, refresh, refreshing } =
    useAsyncData(() => progressApi.achievement(achievementId), [achievementId]);
  const [opening, setOpening] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const back = () =>
    navigation.canGoBack()
      ? navigation.goBack()
      : navigation.navigate('Passport');

  const openWeb = () =>
    openWebApp(passportWebUrl()).then(opened => {
      if (!opened)
        toast.error("Couldn't open the IST website", { placement: 'bottom' });
    });

  const openEvidence = async (e: Evidence) => {
    if (e.kind === 'link' && e.url) {
      if (!(await openLink(e.url, { title: e.label, mime: e.mime })))
        toast.error("Couldn't open the link", { placement: 'bottom' });
      return;
    }
    if (e.kind !== 'file' || opening) return;
    setOpening(e.id);
    try {
      const file = await progressApi.evidenceFile(e.id);
      if (!previewKind(file.uri, file.mime)) {
        toast.neutral('This file can only be opened on the IST website.', {
          placement: 'bottom',
        });
        return;
      }
      if (!(await openLink(file.uri, { title: e.label, mime: file.mime })))
        toast.error("Couldn't open the file", { placement: 'bottom' });
    } catch {
      toast.error("Couldn't load the file. Try again.", {
        placement: 'bottom',
      });
    } finally {
      setOpening(null);
    }
  };

  const text = (label: string, value: string | null, testID: string) =>
    value ? (
      <View style={styles.block} testID={testID}>
        <Text variant="caption" color="textSecondary">
          {label}
        </Text>
        <Text color="textBody">{value}</Text>
      </View>
    ) : null;

  const evidenceRow = (e: Evidence, i: number) => {
    const Icon = e.kind === 'record' ? ShieldCheck : e.kind === 'link' ? Link2 : FileText;
    const body = (
      <>
        <Icon size={16} color={colors.textSecondary} />
        <View style={p.sp}>
          <Text
            variant={e.kind === 'record' ? 'body' : 'bodyStrong'}
            color={e.kind === 'record' ? 'textBody' : 'secondary'}
          >
            {e.label}
          </Text>
          {e.size ? (
            <Text variant="caption" color="textSecondary">
              {e.size}
            </Text>
          ) : null}
        </View>
        {e.kind === 'record' ? null : opening === e.id ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <ExternalLink size={14} color={colors.secondary} />
        )}
      </>
    );
    return e.kind === 'record' ? (
      <View
        key={e.id}
        style={[styles.ev, i > 0 && p.divider]}
        testID={`achievement.evidence.${e.id}`}
      >
        {body}
      </View>
    ) : (
      <Touchable
        key={e.id}
        onPress={() => openEvidence(e)}
        accessibilityRole={e.kind === 'link' ? 'link' : 'button'}
        accessibilityLabel={`Open ${e.label}`}
        style={[styles.ev, i > 0 && p.divider]}
        testID={`achievement.evidence.${e.id}`}
      >
        {body}
      </Touchable>
    );
  };

  const content = (a: AchievementDetail) => (
    <>
      <Card testID="achievement.card">
        <View style={styles.tags}>
          <Tag
            label={a.statusLabel}
            tone={TONE[a.status]}
            icon={a.status === 'verified' ? ShieldCheck : undefined}
            testID="achievement.status"
          />
          <Tag label={a.category} testID="achievement.category" />
        </View>
        <Text variant="headline" accessibilityRole="header" style={styles.title}>
          {a.title}
        </Text>
        <Text color="textSecondary" testID="achievement.source">
          {[a.issuer, a.issuer === a.source ? null : `via ${a.source}`]
            .filter(Boolean)
            .join(' · ') || a.source}
        </Text>
        <View style={styles.facts}>
          {a.dates ? (
            <View style={styles.fact}>
              <Text variant="caption" color="textSecondary">
                Date
              </Text>
              <Text variant="bodyStrong" testID="achievement.dates">
                {a.dates}
              </Text>
            </View>
          ) : null}
          {a.verifiedOn ? (
            <View style={styles.fact}>
              <Text variant="caption" color="textSecondary">
                Verified
              </Text>
              <Text variant="bodyStrong" testID="achievement.verified">
                {a.verifiedOn}
              </Text>
            </View>
          ) : a.submittedOn ? (
            <View style={styles.fact}>
              <Text variant="caption" color="textSecondary">
                Submitted
              </Text>
              <Text variant="bodyStrong" testID="achievement.submitted">
                {a.submittedOn}
              </Text>
            </View>
          ) : null}
          {a.role ? (
            <View style={styles.fact}>
              <Text variant="caption" color="textSecondary">
                Role
              </Text>
              <Text variant="bodyStrong" testID="achievement.role">
                {a.role}
              </Text>
            </View>
          ) : null}
          {a.outcome ? (
            <View style={styles.fact}>
              <Text variant="caption" color="textSecondary">
                Outcome
              </Text>
              <Text variant="bodyStrong" testID="achievement.outcome">
                {a.outcome}
              </Text>
            </View>
          ) : null}
          {a.facts.map(f => (
            <View key={f.label} style={styles.fact}>
              <Text variant="caption" color="textSecondary">
                {f.label}
              </Text>
              <Text variant="bodyStrong" testID={`achievement.fact.${f.label}`}>
                {f.value}
              </Text>
            </View>
          ))}
        </View>
        {text('Description', a.description, 'achievement.description')}
        {text('Your contribution', a.contribution, 'achievement.contribution')}
      </Card>

      <Card testID="achievement.evidence">
        <Text variant="title" style={styles.secTitle}>
          Evidence
        </Text>
        {a.evidence.length ? (
          a.evidence.map(evidenceRow)
        ) : (
          <Text color="textSecondary">No evidence added.</Text>
        )}
      </Card>

      {a.reviews.length ? (
        <Card testID="achievement.reviews">
          <Text variant="title" style={styles.secTitle}>
            Reviews
          </Text>
          {a.reviews.map((r, i) => (
            <View
              key={r.id}
              style={[styles.review, i > 0 && p.divider]}
              testID={`achievement.review.${r.id}`}
            >
              <View style={p.row}>
                <Text variant="bodyStrong" style={p.sp}>
                  {r.decision}
                </Text>
                {r.date ? (
                  <Text variant="caption" color="textSecondary">
                    {r.date}
                  </Text>
                ) : null}
              </View>
              {r.note ? <Text color="textBody">{r.note}</Text> : null}
            </View>
          ))}
        </Card>
      ) : null}

      {a.history.length ? (
        <Card testID="achievement.history">
          <Touchable
            onPress={() => setShowHistory(v => !v)}
            accessibilityRole="button"
            accessibilityState={{ expanded: showHistory }}
            style={p.row}
            testID="achievement.history.toggle"
          >
            <Text variant="title" style={p.sp}>
              History
            </Text>
            <Text variant="caption" color="textSecondary">
              {a.history.length === 1
                ? '1 change'
                : `${a.history.length} changes`}
            </Text>
            {showHistory ? (
              <ChevronUp size={16} color={colors.textSecondary} />
            ) : (
              <ChevronDown size={16} color={colors.textSecondary} />
            )}
          </Touchable>
          {showHistory
            ? a.history.map(h => (
                <View
                  key={h.revision}
                  style={[styles.review, p.divider]}
                  testID={`achievement.history.${h.revision}`}
                >
                  <View style={p.row}>
                    <Text variant="bodyStrong" style={p.sp}>
                      Revision {h.revision}
                    </Text>
                    <Text variant="caption" color="textSecondary">
                      {h.date}
                    </Text>
                  </View>
                  <Text variant="caption" color="textSecondary">
                    {h.source}
                  </Text>
                </View>
              ))
            : null}
        </Card>
      ) : null}
    </>
  );

  return (
    <Screen
      edges={['top', 'bottom']}
      onRefresh={data ? refresh : undefined}
      refreshing={refreshing}
      topBar={
        <PButton
          label="Passport"
          icon={ArrowLeft}
          small
          onPress={back}
          testID="achievement.back"
        />
      }
      footer={
        data?.canChangeOnWeb ? (
          <Button
            label="Add or change on web"
            icon={PenLine}
            variant="outline"
            onPress={openWeb}
            testID="achievement.web"
          />
        ) : undefined
      }
      testID="achievement.screen"
    >
      <View style={styles.gap}>
        {loading ? (
          <View style={styles.gap} testID="achievement.loading">
            <Skeleton height={200} radius={10} />
            <Skeleton height={90} radius={10} />
          </View>
        ) : failed || !data ? (
          <ErrorState
            title="Couldn't load this achievement"
            message={error}
            onRetry={retry}
          />
        ) : (
          content(data)
        )}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  gap: { gap: 14 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  title: { marginTop: 10, marginBottom: 4 },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 10,
    columnGap: 18,
    marginTop: 14,
  },
  fact: { minWidth: 110, gap: 1 },
  block: { gap: 2, marginTop: 14 },
  secTitle: { marginBottom: 6 },
  ev: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  review: { gap: 4, paddingVertical: 10 },
}));
