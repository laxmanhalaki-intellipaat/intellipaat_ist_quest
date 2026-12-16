import React, { useState } from 'react';
import { View } from 'react-native';
import { getErrorMessage } from '@services/api';
import { makeStyles } from '@theme';
import { Button, TextField, type TextFieldProps } from '@ui';
import { PassportSheet } from './PassportSheet';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  intro?: string;
  label: string;
  placeholder: string;
  submitLabel: string;
  /** an error message, or null when the text is fine */
  validate: (text: string) => string | null;
  /** throws to show the server's message under the field */
  onSubmit: (text: string) => Promise<void>;
  inputProps?: Partial<TextFieldProps>;
  testID: string;
};

/** One field and a button: add a proof link, ask for a correction. */
export function InputSheet(props: Props) {
  const { open, onClose, title, intro, testID } = props;
  return (
    <PassportSheet
      open={open}
      onClose={onClose}
      title={title}
      intro={intro}
      testID={testID}
    >
      <Body {...props} />
    </PassportSheet>
  );
}

function Body({
  onClose,
  label,
  placeholder,
  submitLabel,
  validate,
  onSubmit,
  inputProps,
  testID,
}: Props) {
  const styles = useStyles();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const send = async () => {
    const problem = validate(text.trim());
    setError(problem ?? undefined);
    if (problem) return;
    setBusy(true);
    try {
      await onSubmit(text.trim());
      onClose();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.body}>
      <TextField
        label={label}
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        error={error}
        testID={`${testID}.input`}
        {...inputProps}
      />
      <View style={styles.row}>
        <Button
          label="Cancel"
          variant="outline"
          onPress={onClose}
          style={styles.flex}
          testID={`${testID}.cancel`}
        />
        <Button
          label={submitLabel}
          onPress={send}
          loading={busy}
          disabled={busy}
          style={styles.flex}
          testID={`${testID}.send`}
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
