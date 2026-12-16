import React, { type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Card, EmptyState, ErrorState, Skeleton } from '@ui';

type Props<T> = {
  state: {
    data: T | null;
    loading: boolean;
    failed: boolean;
    error: string | null;
    retry: () => void;
  };
  /** true when there is nothing to show */
  isEmpty?: (data: T) => boolean;
  empty: { icon: LucideIcon; title: string; message: string };
  errorTitle: string;
  testID: string;
  children: (data: T) => ReactNode;
};

/** Loading skeleton → error with retry → empty → content, for one Progress tab. */
export function TabBody<T>({
  state,
  isEmpty,
  empty,
  errorTitle,
  testID,
  children,
}: Props<T>) {
  const styles = useStyles();
  if (state.loading) {
    return (
      <View style={styles.gap} testID={`${testID}.loading`}>
        <Skeleton height={140} radius={10} />
        <Skeleton height={220} radius={10} />
      </View>
    );
  }
  if (state.failed || state.data == null) {
    return (
      <ErrorState
        title={errorTitle}
        message={state.error}
        onRetry={state.retry}
      />
    );
  }
  if (isEmpty?.(state.data)) {
    return (
      <Card testID={`${testID}.empty`}>
        <EmptyState
          icon={empty.icon}
          title={empty.title}
          message={empty.message}
        />
      </Card>
    );
  }
  return (
    <View style={styles.gap} testID={testID}>
      {children(state.data)}
    </View>
  );
}

const useStyles = makeStyles(() => ({ gap: { gap: 18 } }));
