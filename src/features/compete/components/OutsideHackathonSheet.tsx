import React, { useState } from 'react';
import { View } from 'react-native';
import { useAppDispatch } from '@store/hooks';
import { makeStyles } from '@theme';
import { Button, SegmentedControl, Text, TextField, toast } from '@ui';
import { competeApi } from '../api/compete.api';
import { outsideClaimed } from '../store/compete.slice';
import { CompeteSheet } from './CompeteSheet';

type Props = { open: boolean; onClose: () => void };

const RESULTS = [
  { key: 'Participated', label: 'Participated' },
  { key: 'Finalist', label: 'Finalist' },
  { key: 'Winner', label: 'Winner' },
] as const;
type Result = (typeof RESULTS)[number]['key'];

/** "Add an outside hackathon" claim, checked by the campus before the Passport. */
export function OutsideHackathonSheet({ open, onClose }: Props) {
  return (
    <CompeteSheet
      open={open}
      onClose={onClose}
      title="Add an outside hackathon"
      testID="compete.outside.sheet"
    >
      {open ? <OutsideForm onClose={onClose} /> : null}
    </CompeteSheet>
  );
}

function OutsideForm({ onClose }: { onClose: () => void }) {
  const styles = useStyles();
  const dispatch = useAppDispatch();
  const [name, setName] = useState('');
  const [result, setResult] = useState<Result>('Participated');
  const [proof, setProof] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!name.trim()) {
      toast.error('Please add the event name', { placement: 'bottom' });
      return;
    }
    setSending(true);
    try {
      await competeApi.claimOutsideHackathon(name.trim(), result, proof.trim());
      dispatch(outsideClaimed(`${name.trim()} · ${result}`));
      toast.success('Sent for checking', { placement: 'bottom' });
      onClose();
    } catch {
      toast.error('Could not send it. Please try again', {
        placement: 'bottom',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.body}>
      <TextField
        label="Event name"
        placeholder="e.g. Smart India Hackathon 2026"
        value={name}
        onChangeText={setName}
        testID="compete.outside.name"
      />
      <Text variant="bodyStrong">Your result</Text>
      <SegmentedControl
        segments={[...RESULTS]}
        active={result}
        onChange={setResult}
        fullWidth
        testID="compete.outside.result"
      />
      <TextField
        label="Proof"
        placeholder="Paste a certificate or result link"
        value={proof}
        onChangeText={setProof}
        autoCapitalize="none"
        testID="compete.outside.proof"
      />
      <Text variant="body" color="textSecondary">
        It shows as "claimed" until your campus checks it.
      </Text>
      <Button
        label="Submit for checking"
        onPress={submit}
        loading={sending}
        testID="compete.outside.submit"
      />
    </View>
  );
}

const useStyles = makeStyles(t => ({ body: { gap: t.space.md } }));
