import React, { useState } from 'react';
import { View } from 'react-native';
import { getErrorMessage } from '@services/api';
import { makeStyles } from '@theme';
import { Button, Text } from '@ui';
import { PCheck } from '../proto';
import { PassportSheet } from './PassportSheet';

type Props = {
  open: boolean;
  onClose: () => void;
  /** no proof yet: say so (IST may send it back) */
  noEvidence: boolean;
  onSubmit: () => Promise<void>;
};

/** Send for verification: the web's declaration, ticked by the student. */
export function SubmitSheet({ open, onClose, noEvidence, onSubmit }: Props) {
  return (
    <PassportSheet
      open={open}
      onClose={onClose}
      title="Send to IST to check"
      intro="After you send it, you can't change it unless IST asks for changes."
      testID="achievement.submitSheet"
    >
      <Body onClose={onClose} noEvidence={noEvidence} onSubmit={onSubmit} />
    </PassportSheet>
  );
}

function Body({ onClose, noEvidence, onSubmit }: Omit<Props, 'open'>) {
  const styles = useStyles();
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const send = async () => {
    setBusy(true);
    setError('');
    try {
      await onSubmit();
      onClose();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.body}>
      {noEvidence ? (
        <Text color="warningText" testID="achievement.submitSheet.noProof">
          You haven't added any proof. IST may ask for a certificate or a
          link before it can check this.
        </Text>
      ) : null}
      <PCheck
        checked={agree}
        onChange={setAgree}
        label="I declare that this claim and its proof are genuine, and that the contribution described is my own."
        testID="achievement.submitSheet.agree"
      />
      {error ? (
        <Text color="danger" testID="achievement.submitSheet.error">
          {error}
        </Text>
      ) : null}
      <View style={styles.row}>
        <Button
          label="Cancel"
          variant="outline"
          onPress={onClose}
          style={styles.flex}
        />
        <Button
          label="Send"
          onPress={send}
          loading={busy}
          disabled={busy || !agree}
          style={styles.flex}
          testID="achievement.submitSheet.send"
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  body: { gap: t.space.lg },
  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
}));
