import React from 'react';
import { CircleExclamationPoint } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text } from '../../primitives/Text';
import { Button } from '../Button';

type Props = {
  title?: string;
  message?: string | null;
  onRetry?: () => void;
  retrying?: boolean;
  testID?: string;
};

export function ErrorState({
  title = "Couldn't load this",
  message,
  onRetry,
  retrying,
  testID = 'errorState',
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.box} testID={testID} accessibilityRole="alert">
      <CircleExclamationPoint size={22} color={colors.danger} />
      <Text variant="subtitle" align="center">
        {title}
      </Text>
      {message ? (
        <Text variant="caption" color="textSecondary" align="center">
          {message}
        </Text>
      ) : null}
      {onRetry && (
        <Button
          label="Retry"
          variant="outline"
          size="sm"
          onPress={onRetry}
          loading={retrying}
          style={styles.button}
          testID={`${testID}.retry`}
        />
      )}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  box: {
    alignItems: 'center',
    gap: t.space.xs + 2,
    paddingVertical: t.space.lg,
  },
  button: { marginTop: t.space.sm },
}));
