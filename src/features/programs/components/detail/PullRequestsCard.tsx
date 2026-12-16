import React, { useState } from 'react';
import { Upload } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Button, Text, Touchable } from '@ui';
import type { PullRequest } from '../../models/programs.types';
import { PField, S, T, Tag } from '../proto';
import { ErrorLine, SectionCard, errorText } from './common';

const BAD_URL = 'Paste a link like https://github.com/owner/repo/pull/12.';
const PR_ERRORS = {
  qst_bad_pr_url: BAD_URL,
  qst_pr_taken: 'Another student has already added this pull request.',
};
const PR_URL = /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/pull\/\d+\/?$/;

/** A GitHub pull request link (what the server accepts). */
export const isPullRequestUrl = (url: string) => PR_URL.test(url.trim());

type Props = {
  pullRequests: PullRequest[];
  canAdd: boolean;
  onAdd: (url: string, title: string) => Promise<void>;
  onOpen: (url: string) => void;
};

/** Pull requests: repo#number, state, verification; add one by hand. */
export function PullRequestsCard({
  pullRequests,
  canAdd,
  onAdd,
  onOpen,
}: Props) {
  const [adding, setAdding] = useState(false);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const close = () => {
    setAdding(false);
    setUrl('');
    setTitle('');
    setError(null);
  };
  const add = async () => {
    if (!isPullRequestUrl(url)) {
      setError(BAD_URL);
      return;
    }
    setError(null);
    setSending(true);
    try {
      await onAdd(url, title);
      close();
    } catch (e) {
      setError(errorText(e, PR_ERRORS));
    } finally {
      setSending(false);
    }
  };

  return (
    <SectionCard
      title="Pull requests"
      right={
        canAdd && !adding ? (
          <Button
            label="Add one by hand"
            icon={Upload}
            variant="outline"
            size="sm"
            onPress={() => setAdding(true)}
            testID="program.prs.add"
          />
        ) : undefined
      }
      testID="program.prs"
    >
      {adding ? (
        <View style={styles.form} testID="program.prs.form">
          <PField
            label="Pull request link"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            value={url}
            onChangeText={setUrl}
            placeholder="https://github.com/owner/repo/pull/123"
            testID="program.prs.url"
          />
          <PField
            label="Short title"
            optional
            value={title}
            onChangeText={setTitle}
            placeholder="What does it change?"
            testID="program.prs.title"
          />
          <Text style={[T.xs, T.mut, styles.note]}>
            Your mentor checks it before it counts.
          </Text>
          <ErrorLine text={error} testID="program.prs.error" />
          <View style={[S.row, styles.actions]}>
            <Button
              label="Add"
              variant="primaryOutline"
              size="sm"
              onPress={add}
              loading={sending}
              testID="program.prs.submit"
            />
            <Button
              label="Cancel"
              variant="outline"
              size="sm"
              onPress={close}
              testID="program.prs.cancel"
            />
          </View>
        </View>
      ) : null}

      {pullRequests.length === 0 ? (
        <Text style={[T.sm, T.mut]} testID="program.prs.none">
          No pull requests yet. They show up here once GitHub is connected, or
          add them by hand.
        </Text>
      ) : null}
      {pullRequests.map((pr, i) => (
        <Touchable
          key={pr.id}
          onPress={() => onOpen(pr.url)}
          accessibilityRole="link"
          style={[S.lrow, i > 0 && S.listDivider]}
          testID={`program.pr.${pr.id}`}
        >
          <View style={S.flex}>
            <Text style={T.itemTitle}>{pr.title}</Text>
            <Text style={[T.xs, T.mut]}>
              {[pr.ref, pr.diff].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <View style={styles.tags}>
            <Tag label={pr.stateLabel} tone={pr.tone} />
            {pr.verification ? (
              <Tag
                label={pr.verification}
                tone={pr.verification === 'Rejected' ? 'rd' : 'pu'}
                testID={`program.pr.${pr.id}.check`}
              />
            ) : null}
          </View>
        </Touchable>
      ))}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  form: { marginBottom: 8 },
  note: { marginTop: -6, marginBottom: 12 },
  actions: { gap: 8 },
  tags: { gap: 4, alignItems: 'flex-end' },
});
