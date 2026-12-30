import React from 'react';
import { ArrowRight, Check, Clock3, Download } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { ErrorState, Skeleton, Text, toast } from '@ui';
import type { AssessmentResult } from '../../models/assessments.types';
import { CloseX, DialogFrame } from '../DialogFrame';
import { PButton, Tag, useProto } from '../proto';
import { ScoreRing } from '../ScoreRing';

type Props = {
  /** null = closed */
  resultId: string | null;
  result: AssessmentResult | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onClose: () => void;
  onNext: (target: AssessmentResult['next']['target']) => void;
};

/** Released result (prototype `A.vres`, `.rgm` sheet). */
export function ResultDialog({
  resultId,
  result: r,
  loading,
  error,
  onRetry,
  onClose,
  onNext,
}: Props) {
  const styles = useStyles();
  const p = useProto();
  const { colors } = useTheme();
  const ok = !!r?.qualified;
  /** released without a pass or fail decision */
  const undecided = r != null && r.qualified == null;
  return (
    <DialogFrame
      visible={resultId != null}
      onClose={onClose}
      radius={16}
      testID="assess.result"
    >
      <View style={styles.head}>
        <View style={p.sp}>
          <Text variant="caption" color="textSecondary">
            {r ? `Result · ${r.date}` : 'Result'}
          </Text>
          <Text variant="headline" style={styles.title}>
            {r?.title ?? 'Assessment result'}
          </Text>
        </View>
        <CloseX bare onPress={onClose} testID="assess.result.close" />
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.body}>
        {loading ? (
          <View style={styles.loading} testID="assess.result.loading">
            <Skeleton height={116} radius={10} />
            <Skeleton height={120} radius={10} />
          </View>
        ) : error || !r ? (
          <ErrorState
            title="Couldn't load this result"
            message={error}
            onRetry={onRetry}
          />
        ) : (
          <>
            <View
              style={[
                styles.top,
                {
                  backgroundColor: undecided
                    ? colors.surfaceMuted
                    : ok
                    ? colors.successSoft
                    : colors.dangerSoft,
                },
              ]}
            >
              <ScoreRing
                percent={r.score}
                color={undecided ? 'secondary' : ok ? 'success' : 'danger'}
                testID="assess.result.score"
              />
              <View style={p.sp}>
                {undecided ? null : (
                  <Tag
                    label={ok ? 'Qualified' : 'Not yet'}
                    icon={ok ? Check : undefined}
                    tone={ok ? 'gr' : 'rd'}
                  />
                )}
                <Text
                  variant="bodyLarge"
                  color="textBody"
                  style={styles.outcome}
                >
                  {r.passMark != null ? `Pass mark is ${r.passMark}%. ` : ''}
                  {r.outcome}
                </Text>
              </View>
            </View>
            <View style={styles.tiles}>
              {[
                { icon: Check, label: 'Questions', value: r.questions },
                { icon: Clock3, label: 'Time taken', value: r.time },
              ].map(({ icon: Icon, label, value }) => (
                <View key={label} style={styles.tile}>
                  <View style={styles.ti}>
                    <Icon size={18} color={colors.primary} />
                  </View>
                  <View>
                    <Text variant="caption" color="textSecondary">
                      {label}
                    </Text>
                    <Text variant="bodyStrong" style={styles.tileValue}>
                      {value}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
            {r.topics.length ? (
              <Text variant="bodyStrong" style={styles.pgH}>
                By topic
              </Text>
            ) : null}
            <View style={styles.secs}>
              {r.topics.map(t => {
                const pass = t.score >= (r.passMark ?? 0);
                return (
                  <View key={t.name}>
                    <View style={styles.topicRow}>
                      <Text variant="caption" color="textBody" style={p.sp}>
                        {t.name}
                      </Text>
                      <Text variant="bodyStrong">{t.score}%</Text>
                    </View>
                    <View
                      style={styles.bar}
                      accessibilityRole="progressbar"
                      accessibilityLabel={`${t.name}: ${t.score} percent`}
                    >
                      <View
                        style={[
                          styles.fill,
                          {
                            width: `${t.score}%`,
                            backgroundColor: pass
                              ? colors.success
                              : colors.danger,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
            {r.facultyNote ? (
              <>
                <Text variant="bodyStrong" style={styles.pgH}>
                  Note from your faculty
                </Text>
                <Text variant="bodyLarge" color="textBody" style={styles.note}>
                  {r.facultyNote}
                </Text>
              </>
            ) : null}
          </>
        )}
      </ScrollView>
      {r ? (
        <View style={styles.foot}>
          <PButton
            label="Download"
            icon={Download}
            onPress={() =>
              toast.success('Result downloaded as PDF', { placement: 'bottom' })
            }
            testID="assess.result.download"
          />
          <View style={p.sp} />
          <PButton
            label={r.next.label}
            variant="p"
            trailingIcon={ArrowRight}
            onPress={() => onNext(r.next.target)}
            testID="assess.result.next"
          />
        </View>
      ) : null}
    </DialogFrame>
  );
}

const useStyles = makeStyles(t => ({
  head: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingTop: 22,
    paddingHorizontal: 24,
  },
  title: { marginTop: 4 },
  scroll: { flexGrow: 0 },
  body: { paddingTop: 20, paddingHorizontal: 24, paddingBottom: 4 },
  loading: { gap: 12 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    padding: 16,
    borderRadius: t.radii.lg,
    marginBottom: 14,
  },
  outcome: { marginTop: 8 },
  tiles: { gap: 12 },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: t.colors.border,
    borderRadius: t.radii.lg,
  },
  ti: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: t.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileValue: { marginTop: 2 },
  pgH: { marginTop: 20, marginBottom: 8 },
  secs: { gap: 12 },
  topicRow: { flexDirection: 'row', alignItems: 'center' },
  bar: {
    height: 6,
    borderRadius: 10,
    backgroundColor: t.colors.surfaceMuted,
    overflow: 'hidden',
    marginTop: 6,
  },
  fill: { height: '100%', borderRadius: 10 },
  note: {},
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 20,
    paddingHorizontal: 24,
    paddingBottom: 24,
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: t.colors.divider,
    backgroundColor: t.isDark ? t.colors.surface : '#FCFCFD',
  },
}));
