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
  MessageSquareWarning,
  PenLine,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { getErrorMessage } from '@services/api';
import { openLink, previewKind } from '@services/links/openLink';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  Screen,
  Skeleton,
  Text,
  Touchable,
  toast,
} from '@ui';
import { progressApi } from '../../api/progress.api';
import {
  AchievementFormSheet,
  InputSheet,
  SubmitSheet,
} from '../../components/passportEdit';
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
  withdrawn: 'plain',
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
  type SheetName = 'edit' | 'link' | 'submit' | 'correction' | 'withdraw';
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const close = () => setSheet(null);

  const back = () =>
    navigation.canGoBack()
      ? navigation.goBack()
      : navigation.navigate('Passport');

  const removeEvidence = async (e: Evidence) => {
    if (removing) return;
    setRemoving(e.id);
    try {
      await progressApi.removeEvidence(achievementId, e.id);
      toast.success('Proof removed', { placement: 'bottom' });
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err), { placement: 'bottom' });
    } finally {
      setRemoving(null);
    }
  };

  const withdraw = async () => {
    setWithdrawing(true);
    try {
      await progressApi.withdrawAchievement(achievementId);
      toast.success('Draft withdrawn', { placement: 'bottom' });
      close();
      back();
    } catch (err) {
      toast.error(getErrorMessage(err), { placement: 'bottom' });
    } finally {
      setWithdrawing(false);
    }
  };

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

  const evidenceRow = (e: Evidence, i: number, canRemove: boolean) => {
    const Icon =
      e.kind === 'record' ? ShieldCheck : e.kind === 'link' ? Link2 : FileText;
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
        {canRemove && e.kind !== 'record' ? (
          removing === e.id ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            <Touchable
              onPress={() => removeEvidence(e)}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${e.label}`}
              hitSlop={10}
              testID={`achievement.evidence.${e.id}.remove`}
            >
              <X size={16} color={colors.textSecondary} />
            </Touchable>
          )
        ) : null}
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
        <Text
          variant="headline"
          accessibilityRole="header"
          style={styles.title}
        >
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
          a.evidence.map((e, i) => evidenceRow(e, i, a.canEdit))
        ) : (
          <Text color="textSecondary">No evidence added.</Text>
        )}
        {a.canEdit ? (
          <PButton
            label="Add a proof link"
            icon={Plus}
            small
            onPress={() => setSheet('link')}
            style={styles.addLink}
            testID="achievement.addLink"
          />
        ) : null}
      </Card>

      {a.canEdit ||
      a.canSubmit ||
      a.status === 'draft' ||
      a.canRequestCorrection ? (
        <Card testID="achievement.actions">
          {a.canSubmit ? (
            <Text color="textSecondary" style={styles.note}>
              {a.status === 'draft'
                ? 'This is a draft. Only you can see it until you send it to IST.'
                : 'IST asked for changes. Fix them, then send it again.'}
            </Text>
          ) : null}
          {a.status === 'verified' && a.canRequestCorrection ? (
            <Text color="textSecondary" style={styles.note}>
              Verified facts can't be edited. If something is wrong, ask IST to
              correct it.
            </Text>
          ) : null}
          <View style={styles.actions}>
            {a.canEdit ? (
              <PButton
                label="Edit details"
                icon={PenLine}
                onPress={() => setSheet('edit')}
                testID="achievement.edit"
              />
            ) : null}
            {a.status === 'draft' ? (
              <PButton
                label="Withdraw draft"
                icon={Trash2}
                onPress={() => setSheet('withdraw')}
                testID="achievement.withdraw"
              />
            ) : null}
            {a.canRequestCorrection ? (
              <PButton
                label="Ask for a correction"
                icon={MessageSquareWarning}
                onPress={() => setSheet('correction')}
                testID="achievement.correction"
              />
            ) : null}
          </View>
        </Card>
      ) : null}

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
        data?.canSubmit ? (
          <Button
            label="Send to IST to check"
            icon={Send}
            onPress={() => setSheet('submit')}
            testID="achievement.submit"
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
      {data ? (
        <>
          <AchievementFormSheet
            open={sheet === 'edit'}
            onClose={close}
            editing={{ id: data.id, version: data.version, form: data.form }}
            onSaved={() => refresh()}
          />
          <InputSheet
            open={sheet === 'link'}
            onClose={close}
            title="Add a proof link"
            intro="A certificate, result page or post that shows this achievement."
            label="Link"
            placeholder="https://…"
            submitLabel="Add link"
            inputProps={{
              autoCapitalize: 'none',
              autoCorrect: false,
              keyboardType: 'url',
            }}
            validate={t =>
              /^https:\/\/\S+$/.test(t)
                ? null
                : 'Use a full link starting with https://'
            }
            onSubmit={async t => {
              await progressApi.addEvidenceLink(data.id, t);
              toast.success('Link added', { placement: 'bottom' });
              await refresh();
            }}
            testID="achievement.linkSheet"
          />
          <InputSheet
            open={sheet === 'correction'}
            onClose={close}
            title="Ask for a correction"
            intro="An IST administrator reads it and fixes the record if needed."
            label="What is wrong?"
            placeholder="e.g. The end date should be 23 Nov 2026"
            submitLabel="Send request"
            inputProps={{ multiline: true, maxLength: 1000 }}
            validate={t =>
              t.length >= 10 ? null : 'Write at least 10 characters'
            }
            onSubmit={async t => {
              await progressApi.requestCorrection(data.id, t);
              toast.success('Correction requested. IST will review it.', {
                placement: 'bottom',
              });
              await refresh();
            }}
            testID="achievement.correctionSheet"
          />
          <SubmitSheet
            open={sheet === 'submit'}
            onClose={close}
            noEvidence={!data.evidence.some(e => e.kind !== 'record')}
            onSubmit={async () => {
              await progressApi.submitAchievement(data.id, data.version);
              toast.success('Sent to IST to check', { placement: 'bottom' });
              await refresh();
            }}
          />
          <ConfirmDialog
            visible={sheet === 'withdraw'}
            icon={Trash2}
            tone="danger"
            title="Withdraw this draft?"
            message="It is deleted and can't be brought back."
            confirmLabel="Withdraw"
            onConfirm={withdraw}
            onCancel={close}
            loading={withdrawing}
            testID="achievement.withdrawDialog"
          />
        </>
      ) : null}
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
  addLink: { alignSelf: 'flex-start', marginTop: 10 },
  note: { marginBottom: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
}));
