import React, { useState } from 'react';
import { CalendarClock } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { openExternal } from '@services/links/openLink';
import { Button, Skeleton, Text, toast } from '@ui';
import { programsApi } from '../../api/programs.api';
import type { Interview } from '../../models/programs.types';
import { P, S, T, Tag } from '../proto';
import { ErrorLine, SectionCard, TextButton, errorText } from './common';

const INTERVIEW_ERRORS = {
  qst_slot_full: 'That slot has just filled up. Pick another one.',
  qst_too_late: 'Booking has closed for that slot. Pick a later one.',
};

/** ICPC coach interview: my booking, open slots, book / move / cancel. */
export function InterviewCard({ cohortId }: { cohortId: string }) {
  const q = useAsyncData(() => programsApi.getInterview(cohortId), [cohortId]);
  const [busy, setBusy] = useState<number | 'cancel' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (key: number | 'cancel', action: () => Promise<void>) => {
    setError(null);
    setBusy(key);
    try {
      await action();
      await q.refresh();
    } catch (e) {
      setError(errorText(e, INTERVIEW_ERRORS));
    } finally {
      setBusy(null);
    }
  };
  const book = (slotId: number) =>
    run(slotId, async () => {
      await programsApi.bookInterview(cohortId, slotId);
      toast.success('Interview booked');
    });
  const cancel = () =>
    run('cancel', async () => {
      await programsApi.cancelInterview(cohortId);
      toast.neutral('Interview cancelled');
    });

  if (q.loading)
    return (
      <SectionCard title="Interview" testID="program.interview">
        <Skeleton height={60} />
      </SectionCard>
    );
  if (!q.data)
    return (
      <SectionCard title="Interview" testID="program.interview">
        <Text style={[T.sm, T.mut]}>Couldn't load the interview slots.</Text>
        <Button
          label="Try again"
          variant="outline"
          size="sm"
          onPress={q.retry}
          style={styles.start}
          testID="program.interview.retry"
        />
      </SectionCard>
    );

  return (
    <InterviewBody
      interview={q.data}
      busy={busy}
      error={error}
      onBook={book}
      onCancel={cancel}
    />
  );
}

function InterviewBody({
  interview: d,
  busy,
  error,
  onBook,
  onCancel,
}: {
  interview: Interview;
  busy: number | 'cancel' | null;
  error: string | null;
  onBook: (slotId: number) => void;
  onCancel: () => void;
}) {
  const b = d.booking;
  const canChange = !b || b.canChange;
  return (
    <SectionCard
      title={d.title}
      right={b ? <Tag label="Booked" tone="gr" /> : undefined}
      testID="program.interview"
    >
      {d.window ? (
        <Text style={[T.xs, T.mut, styles.mb10]}>{d.window}</Text>
      ) : null}
      {d.blockers.map(m => (
        <Text
          key={m}
          style={[T.sm, styles.blocker]}
          testID="program.interview.blocker"
        >
          {m}
        </Text>
      ))}

      {b ? (
        <View style={styles.booking} testID="program.interview.booking">
          <View style={[S.row, styles.gap10]}>
            <CalendarClock size={18} color={P.or} />
            <View style={S.flex}>
              <Text style={T.itemTitle}>{b.time}</Text>
              <Text style={[T.xs, T.mut]}>
                {[b.mode, b.location].filter(Boolean).join(' · ') ||
                  'Coach interview'}
              </Text>
            </View>
          </View>
          {b.meetingUrl ? (
            <Button
              label="Open meeting link"
              variant="primaryOutline"
              size="sm"
              onPress={() => {
                if (b.meetingUrl) openExternal(b.meetingUrl);
              }}
              style={styles.start}
              testID="program.interview.join"
            />
          ) : null}
          {canChange ? (
            <TextButton
              label={busy === 'cancel' ? 'Cancelling…' : 'Cancel booking'}
              onPress={onCancel}
              disabled={busy != null}
              testID="program.interview.cancel"
            />
          ) : (
            <Text style={[T.xs, T.mut]}>
              Changes close {d.cutoffHours} hours before the interview.
            </Text>
          )}
        </View>
      ) : null}

      {d.slots.length === 0 ? (
        b ? null : (
          <Text style={[T.sm, T.mut]} testID="program.interview.empty">
            No interview slots yet. You'll get a notification when the coach
            adds them.
          </Text>
        )
      ) : d.canBook && canChange ? (
        <View testID="program.interview.slots">
          <Text style={[T.xsStrong, T.mut, styles.mb6]}>
            {b ? 'Move to another slot' : 'Pick a slot'}
          </Text>
          {d.slots.map((s, i) => (
            <View
              key={s.id}
              style={[S.lrow, i > 0 && S.listDivider]}
              testID={`program.interview.slot.${s.id}`}
            >
              <View style={S.flex}>
                <Text style={T.itemTitle}>{s.time}</Text>
                <Text style={[T.xs, T.mut]}>
                  {[s.mode, s.seats].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Button
                label={s.full ? 'Full' : b ? 'Move' : 'Book'}
                variant="primaryOutline"
                size="sm"
                disabled={s.full || (busy != null && busy !== s.id)}
                loading={busy === s.id}
                onPress={() => onBook(s.id)}
                testID={`program.interview.slot.${s.id}.book`}
              />
            </View>
          ))}
          <Text style={[T.xs, T.mut]}>
            Booking and changes close {d.cutoffHours} hours before each slot.
          </Text>
        </View>
      ) : null}
      <ErrorLine text={error} testID="program.interview.error" />
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  start: { alignSelf: 'flex-start' },
  mb6: { marginBottom: 6 },
  mb10: { marginBottom: 10 },
  gap10: { gap: 10 },
  blocker: { color: P.am, marginBottom: 8 },
  booking: { gap: 10, marginBottom: 12 },
});
