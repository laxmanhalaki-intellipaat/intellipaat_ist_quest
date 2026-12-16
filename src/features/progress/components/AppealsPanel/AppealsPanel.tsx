import React from 'react';
import { Flag } from 'lucide-react-native';
import { View } from 'react-native';
import { useAsyncData } from '@hooks/useAsyncData';
import { makeStyles } from '@theme';
import { Card, Text } from '@ui';
import { progressApi } from '../../api/progress.api';
import type { AppealStatus } from '../../models/progress.types';
import { LRow } from '../LRow';
import { Tag, useProto, type TagTone } from '../proto';
import { TabBody } from '../TabBody';

const TONE: Record<AppealStatus, TagTone> = {
  waiting: 'am',
  review: 'pu',
  accepted: 'gr',
  rejected: 'rd',
  withdrawn: 'plain',
};

/** Appeals tab (prototype `appeals()`). */
export function AppealsPanel() {
  const p = useProto();
  const styles = useStyles();
  const appeals = useAsyncData(() => progressApi.appeals());
  return (
    <TabBody
      state={appeals}
      isEmpty={a => a.length === 0}
      empty={{
        icon: Flag,
        title: 'No appeals',
        message:
          'If a mark or a contest result looks wrong, you can appeal it from that result.',
      }}
      errorTitle="Couldn't load your appeals"
      testID="progress.appeals"
    >
      {list => (
        <Card>
          <View style={p.sec}>
            <Text variant="title" style={p.sp}>
              My appeals
            </Text>
            <Text variant="caption" color="textSecondary">
              Staff review each one
            </Text>
          </View>
          {list.map((a, i) => (
            <View key={a.id}>
              <LRow
                title={a.title}
                subtitle={a.sent}
                divider={i > 0}
                testID={`progress.appeal.${a.id}`}
                right={<Tag label={a.statusLabel} tone={TONE[a.status]} />}
              />
              {a.decisionNote ? (
                <Text
                  variant="caption"
                  color="textSecondary"
                  style={styles.note}
                  testID={`progress.appeal.${a.id}.note`}
                >
                  {a.decisionNote}
                </Text>
              ) : null}
            </View>
          ))}
        </Card>
      )}
    </TabBody>
  );
}

const useStyles = makeStyles(() => ({
  note: { marginTop: -4, marginBottom: 10 },
}));
