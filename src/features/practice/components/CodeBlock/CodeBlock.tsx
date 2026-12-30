import React from 'react';
import { ScrollView } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '@ui';

/** Code or compiler output to read: monospace, long lines scroll sideways. */
export function CodeBlock({
  text,
  danger,
  testID,
}: {
  text: string;
  danger?: boolean;
  testID?: string;
}) {
  const styles = useStyles();
  return (
    <ScrollView
      horizontal
      style={styles.box}
      contentContainerStyle={styles.content}
      testID={testID}
    >
      <Text
        selectable
        color={danger ? 'dangerText' : 'textPrimary'}
        style={styles.code}
      >
        {text.replace(/\n+$/, '')}
      </Text>
    </ScrollView>
  );
}

const useStyles = makeStyles(t => ({
  box: { borderRadius: t.radii.md, backgroundColor: t.colors.surfaceMuted },
  content: { padding: 14 },
  code: { ...t.typography.codeSmall },
}));
