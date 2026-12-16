import React, { useState } from 'react';
import { View } from 'react-native';
import { useAppDispatch } from '@store/hooks';
import { makeStyles } from '@theme';
import { Button, FilterChips, Text, TextField, toast } from '@ui';
import { competeApi } from '../api/compete.api';
import { appealSent } from '../store/compete.slice';
import { CompeteSheet } from './CompeteSheet';

type Props = {
  open: boolean;
  contestId: string;
  options: string[];
  onClose: () => void;
};

/** "Raise an appeal": which problem + what looks wrong. */
export function AppealSheet({ open, contestId, options, onClose }: Props) {
  return (
    <CompeteSheet
      open={open}
      onClose={onClose}
      title="Raise an appeal"
      testID="results.appeal.sheet"
    >
      {open ? (
        <AppealForm contestId={contestId} options={options} onClose={onClose} />
      ) : null}
    </CompeteSheet>
  );
}

function AppealForm({ contestId, options, onClose }: Omit<Props, 'open'>) {
  const styles = useStyles();
  const dispatch = useAppDispatch();
  const [about, setAbout] = useState(options[0] ?? '');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!text.trim()) {
      toast.error('Please explain what looks wrong', { placement: 'bottom' });
      return;
    }
    setSending(true);
    try {
      await competeApi.sendAppeal(contestId, about, text.trim());
      dispatch(appealSent({ contestId, about }));
      toast.success('Appeal sent. Track it in Progress, Appeals', {
        placement: 'bottom',
      });
      onClose();
    } catch {
      toast.error('Could not send the appeal. Please try again', {
        placement: 'bottom',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.body}>
      <Text variant="bodyLarge" color="textSecondary">
        A person checks every appeal within 2 working days.
      </Text>
      <Text variant="bodyStrong">Which problem?</Text>
      <FilterChips
        chips={options.map(o => ({ key: o, label: o }))}
        active={about}
        onChange={setAbout}
        testID="results.appeal.about"
      />
      <TextField
        multiline
        label="What looks wrong?"
        placeholder="Explain in your own words"
        value={text}
        onChangeText={setText}
        maxLength={1000}
        testID="results.appeal.text"
      />
      <Button
        label="Send appeal"
        onPress={send}
        loading={sending}
        testID="results.appeal.send"
      />
    </View>
  );
}

const useStyles = makeStyles(t => ({ body: { gap: t.space.md } }));
