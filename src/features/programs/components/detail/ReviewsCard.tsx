import React, { useState } from 'react';
import { Check, Star } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from '@ui';
import type { MentorReview, ReviewResponse } from '../../models/programs.types';
import { P, PField, S, T, Tag } from '../proto';
import { ErrorLine, SectionCard, TextButton, errorText } from './common';

const REVIEW_ERRORS = {
  qst_review_resolved: 'This review is closed, so it takes no more responses.',
  qst_empty_text: 'Write your answer first.',
};

type Props = {
  reviews: MentorReview[];
  onRespond: (
    reviewId: string,
    response: ReviewResponse,
    text?: string,
  ) => Promise<void>;
};

/** Mentor reviews: rating, comments, and Acknowledge / Reply / Dispute. */
export function ReviewsCard({ reviews, onRespond }: Props) {
  return (
    <SectionCard title="Mentor reviews" testID="program.reviews">
      {reviews.length === 0 ? (
        <Text style={[T.sm, T.mut]} testID="program.reviews.none">
          No reviews yet. Your mentor's reviews show up here.
        </Text>
      ) : null}
      {reviews.map((r, i) => (
        <ReviewItem
          key={r.id}
          review={r}
          divider={i > 0}
          onRespond={onRespond}
        />
      ))}
    </SectionCard>
  );
}

function ReviewItem({
  review: r,
  divider,
  onRespond,
}: {
  review: MentorReview;
  divider: boolean;
  onRespond: Props['onRespond'];
}) {
  const [mode, setMode] = useState<'responded' | 'disputed' | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const send = async (response: ReviewResponse) => {
    if (response !== 'acknowledged' && !text.trim()) {
      setError(
        response === 'disputed'
          ? 'Say why you disagree.'
          : 'Write your reply first.',
      );
      return;
    }
    setError(null);
    setSending(true);
    try {
      await onRespond(
        r.id,
        response,
        response === 'acknowledged' ? undefined : text,
      );
      setMode(null);
      setText('');
    } catch (e) {
      setError(errorText(e, REVIEW_ERRORS));
    } finally {
      setSending(false);
    }
  };

  return (
    <View
      style={[styles.item, divider && S.listDivider]}
      testID={`program.review.${r.id}`}
    >
      <View style={[S.row, styles.head]}>
        <View style={S.flex}>
          <Text style={T.itemTitle}>{r.title}</Text>
          <Text style={[T.xs, T.mut]}>By {r.mentor}</Text>
        </View>
        {r.rating != null ? (
          <Tag
            label={`${r.rating}/5`}
            tone="am"
            icon={Star}
            testID={`program.review.${r.id}.rating`}
          />
        ) : null}
      </View>
      <Text style={[T.sm, T.ink2, styles.text]}>{r.comments}</Text>

      {r.response ? (
        <View testID={`program.review.${r.id}.response`}>
          <Tag
            label={[r.response.label, r.response.date]
              .filter(Boolean)
              .join(' · ')}
            tone="gr"
            icon={Check}
          />
          {r.response.text ? (
            <View style={styles.quote}>
              <Text style={[T.sm, T.ink2]}>{r.response.text}</Text>
            </View>
          ) : null}
        </View>
      ) : r.canRespond ? (
        mode ? (
          <View>
            <PField
              label={
                mode === 'disputed' ? 'Why do you disagree?' : 'Your reply'
              }
              rows={3}
              value={text}
              onChangeText={setText}
              placeholder={
                mode === 'disputed'
                  ? 'Say what you think is wrong and why'
                  : 'Write your reply to your mentor'
              }
              testID={`program.review.${r.id}.text`}
            />
            {mode === 'disputed' ? (
              <Text style={[T.xs, T.mut, styles.note]}>
                Your programme manager sees it along with the review.
              </Text>
            ) : null}
            <ErrorLine text={error} testID={`program.review.${r.id}.error`} />
            <View style={[S.row, styles.actions]}>
              <Button
                label={mode === 'disputed' ? 'Send to manager' : 'Send reply'}
                variant="primaryOutline"
                size="sm"
                onPress={() => send(mode)}
                loading={sending}
                testID={`program.review.${r.id}.send`}
              />
              <Button
                label="Cancel"
                variant="outline"
                size="sm"
                onPress={() => {
                  setMode(null);
                  setError(null);
                }}
                testID={`program.review.${r.id}.cancel`}
              />
            </View>
          </View>
        ) : (
          <>
            <View style={[S.row, styles.actions]}>
              <Button
                label="Acknowledge"
                variant="primaryOutline"
                size="sm"
                onPress={() => send('acknowledged')}
                loading={sending}
                testID={`program.review.${r.id}.ack`}
              />
              <Button
                label="Reply"
                variant="outline"
                size="sm"
                onPress={() => setMode('responded')}
                testID={`program.review.${r.id}.reply`}
              />
              <TextButton
                label="Dispute"
                onPress={() => setMode('disputed')}
                testID={`program.review.${r.id}.dispute`}
              />
            </View>
            <ErrorLine text={error} testID={`program.review.${r.id}.error`} />
          </>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { paddingVertical: 12 },
  head: { gap: 10, alignItems: 'flex-start' },
  text: { marginTop: 6, marginBottom: 10 },
  quote: {
    borderLeftWidth: 3,
    borderLeftColor: P.pu,
    paddingLeft: 12,
    marginTop: 8,
  },
  note: { marginTop: -6, marginBottom: 10 },
  actions: { gap: 6, flexWrap: 'wrap' },
});
