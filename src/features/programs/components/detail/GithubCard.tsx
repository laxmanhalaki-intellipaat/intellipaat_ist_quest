import React, { useEffect, useRef, useState } from 'react';
import { Check, GitBranch, X } from 'lucide-react-native';
import { AppState, StyleSheet, View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { openExternal } from '@services/links/openLink';
import { typography } from '@theme';
import { Button, Skeleton, Text, toast } from '@ui';
import { programsApi } from '../../api/programs.api';
import { P, T, Tag } from '../proto';
import { SectionCard, errorText } from './common';

const CAN: [boolean, string][] = [
  [true, 'Read your public repositories'],
  [true, 'Read your pull requests and reviews'],
  [false, 'Never push code or change anything on GitHub'],
];

/**
 * The shared IST GitHub connection (GET /me/github). Connect opens GitHub in
 * the browser; it returns to istquest://github (the Programs screen).
 */
export function GithubCard() {
  const q = useAsyncData(programsApi.getGithub);
  const [busy, setBusy] = useState(false);
  const g = q.data;
  const refreshRef = useRef(q.refresh);
  refreshRef.current = q.refresh;

  // back from GitHub in the browser: check the connection again
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') refreshRef.current();
    });
    return () => sub.remove();
  }, []);

  const connect = async () => {
    setBusy(true);
    try {
      const url = await programsApi.githubConnectUrl();
      if (!(await openExternal(url))) toast.error("Couldn't open GitHub.");
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  let body;
  if (q.loading) body = <Skeleton height={40} />;
  else if (!g)
    body = (
      <Text style={[T.sm, T.mut]} testID="program.github.error">
        Couldn't check your GitHub connection.
      </Text>
    );
  else if (!g.configured)
    body = (
      <Text style={[T.sm, T.mut]} testID="program.github.notSetUp">
        GitHub connection isn't set up on the server yet. You can still add pull
        requests by hand.
      </Text>
    );
  else if (g.account)
    body = (
      <>
        <Text style={T.itemTitle}>{g.account}</Text>
        <Text style={[T.xs, T.mut]}>Shared IST connection · read-only</Text>
        <View style={styles.ghp}>
          <Text style={[T.xs, T.mut, styles.mb8]}>Quest can</Text>
          {CAN.map(([yes, text]) => (
            <View key={text} style={styles.ghr}>
              {yes ? (
                <Check size={14} color={P.gr} />
              ) : (
                <X size={14} color={P.rd} />
              )}
              <Text style={[T.ink2, styles.ghrText]}>{text}</Text>
            </View>
          ))}
        </View>
      </>
    );
  else
    body = (
      <>
        <Text style={[T.sm, T.mut, styles.mb12]}>
          Connect once for all of IST so your pull requests appear
          automatically. Read-only: Quest can never push code. You can still add
          PRs by hand.
        </Text>
        <Button
          label="Connect GitHub"
          icon={GitBranch}
          variant="primaryOutline"
          onPress={connect}
          loading={busy}
          style={styles.start}
          testID="program.github.connect"
        />
      </>
    );

  return (
    <SectionCard
      title="GitHub"
      right={
        g?.account ? (
          <Tag label="Connected" tone="gr" />
        ) : g ? (
          <Tag label="Not connected" />
        ) : undefined
      }
      testID="program.github"
    >
      {body}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  mb8: { marginBottom: 8 },
  mb12: { marginBottom: 12 },
  start: { alignSelf: 'flex-start' },
  ghp: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: P.line2,
  },
  ghr: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 3,
  },
  ghrText: { ...typography.body },
});
