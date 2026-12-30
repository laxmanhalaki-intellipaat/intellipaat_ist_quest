import React, { type ReactNode } from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { BackLink, ErrorState, PageHeading, Screen, Skeleton } from '@ui';

type Query<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
  refresh: () => void;
  refreshing: boolean;
};

type Props<T> = {
  backLabel: string;
  onBack: () => void;
  query: Query<T>;
  heading: (data: T) => { title: string; subtitle: string };
  children: (data: T) => ReactNode;
  errorTitle: string;
  /** testID prefix: "topic" → topic.screen, topic.back … */
  testID: string;
};

/** A page opened from a Practice tab: back link, title, then its content. */
export function DetailPage<T>({
  backLabel,
  onBack,
  query: q,
  heading,
  children,
  errorTitle,
  testID: id,
}: Props<T>) {
  const styles = useStyles();
  const h = q.data ? heading(q.data) : null;
  return (
    <Screen
      edges={['top', 'bottom']}
      onRefresh={q.data ? q.refresh : undefined}
      refreshing={q.refreshing}
      testID={`${id}.screen`}
    >
      <View style={styles.gap}>
        <BackLink label={backLabel} onPress={onBack} testID={`${id}.back`} />
        {q.data && h ? (
          <>
            <PageHeading
              title={h.title}
              intro={h.subtitle}
              testID={`${id}.heading`}
            />
            {children(q.data)}
          </>
        ) : q.loading ? (
          <View style={styles.gap} testID={`${id}.loading`}>
            <Skeleton height={56} radius={10} />
            <Skeleton height={160} radius={10} />
            <Skeleton height={160} radius={10} />
          </View>
        ) : (
          <ErrorState
            title={errorTitle}
            message={q.error}
            onRetry={q.retry}
            testID={`${id}.error`}
          />
        )}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({ gap: { gap: 14 } }));
