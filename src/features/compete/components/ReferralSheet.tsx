import React, { useState } from 'react';
import { View } from 'react-native';
import { useAppDispatch } from '@store/hooks';
import { makeStyles } from '@theme';
import { Button, Text, TextField, toast } from '@ui';
import { competeApi } from '../api/compete.api';
import type { Referral } from '../models/compete.types';
import { referralRequested } from '../store/compete.slice';
import { CompeteSheet } from './CompeteSheet';

type Props = {
  hackathonId: string;
  teamName: string;
  /** the programme being asked; null = closed */
  referral: Referral | null;
  onClose: () => void;
};

export const referralRules = (title: string) => [
  'We share your team, final submission and hackathon result with them.',
  `${title} reviews it and decides on its own. A referral is not an approval.`,
  'You can withdraw the request any time before they reply.',
];

/** "After the hackathon": ask a programme to look at the project. */
export function ReferralSheet({
  hackathonId,
  teamName,
  referral,
  onClose,
}: Props) {
  return (
    <CompeteSheet
      open={!!referral}
      onClose={onClose}
      overline="Optional referral"
      title={referral ? `Ask ${referral.title} to look at your project` : ''}
      testID="hack.referral.sheet"
    >
      {referral ? (
        <ReferralForm
          hackathonId={hackathonId}
          teamName={teamName}
          referral={referral}
          onClose={onClose}
        />
      ) : null}
    </CompeteSheet>
  );
}

function ReferralForm({
  hackathonId,
  teamName,
  referral,
  onClose,
}: Omit<Props, 'referral'> & { referral: Referral }) {
  const styles = useStyles();
  const dispatch = useAppDispatch();
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);
    try {
      await competeApi.requestReferral(hackathonId, referral.key, note.trim());
      dispatch(referralRequested({ hackathonId, key: referral.key }));
      toast.success(`Request sent to ${referral.title}. Their team decides`, {
        placement: 'bottom',
      });
      onClose();
    } catch {
      toast.error('Could not send the request. Please try again', {
        placement: 'bottom',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.body}>
      {referralRules(referral.title).map(r => (
        <View key={r} style={styles.rule}>
          <Text variant="bodyLarge" color="primary">
            •
          </Text>
          <Text variant="bodyLarge" style={styles.flex}>
            {r}
          </Text>
        </View>
      ))}
      <TextField
        multiline
        optional
        label="Note for their team"
        placeholder="What you want to build next"
        value={note}
        onChangeText={setNote}
        maxLength={500}
        testID="hack.referral.note"
      />
      <Text variant="caption" color="textSecondary">
        {`${teamName} · team lead sends`}
      </Text>
      <View style={styles.actions}>
        <Button
          label="Cancel"
          variant="outline"
          onPress={onClose}
          style={styles.flex}
          testID="hack.referral.cancel"
        />
        <Button
          label="Send request"
          onPress={send}
          loading={sending}
          style={styles.flex}
          testID="hack.referral.send"
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  body: { gap: t.space.md },
  rule: { flexDirection: 'row', gap: t.space.sm },
  actions: { flexDirection: 'row', gap: t.space.md },
  flex: { flex: 1 },
}));
