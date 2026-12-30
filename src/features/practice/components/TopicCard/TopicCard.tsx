import React from 'react';
import { makeStyles } from '@theme';
import { Button, Card, ProgressBar, Text } from '@ui';
import type { TopicCardData } from '../../models/practice.types';

/** Web topic card: title, description, counts, purple progress bar, button. */
export function TopicCard({
  card: c,
  cta,
  onOpen,
  testID,
}: {
  card: TopicCardData;
  /** "Open topic" · "See problems" */
  cta: string;
  onOpen: () => void;
  testID: string;
}) {
  const styles = useStyles();
  return (
    <Card style={styles.card} testID={testID}>
      <Text variant="title">{c.title}</Text>
      {c.description ? (
        <Text color="textSecondary">{c.description}</Text>
      ) : null}
      <Text color="textSecondary">{c.facts}</Text>
      <ProgressBar
        value={c.progress}
        tone="secondary"
        width="100%"
        height={8}
        accessibilityLabel={c.progressLabel}
      />
      <Button
        label={cta}
        variant="primaryOutline"
        onPress={onOpen}
        accessibilityLabel={`${cta}: ${c.title}`}
        style={styles.button}
        testID={`${testID}.open`}
      />
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  card: { gap: 8 },
  button: { marginTop: 8 },
}));
