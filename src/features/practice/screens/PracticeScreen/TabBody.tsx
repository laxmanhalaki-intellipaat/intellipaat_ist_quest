import React, { type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Card, ErrorState, Skeleton } from '@ui';
import { Empty } from '../../components/Proto';

type Props<T> = {
  query: {
    data: T | null;
    loading: boolean;
    error: string | null;
    retry: () => void;
  };
  isEmpty: (data: T) => boolean;
  empty: { icon: LucideIcon; title: string; message: string };
  errorTitle: string;
  children: (data: T) => ReactNode;
  testID: string;
};

/** A tab that loads its own data: skeleton, error with retry, empty, content. */
export function TabBody<T>({
  query: q,
  isEmpty,
  empty,
  errorTitle,
  children,
  testID,
}: Props<T>) {
  const styles = useStyles();
  let body: ReactNode;
  if (q.data) {
    body = isEmpty(q.data) ? (
      <Card>
        <Empty {...empty} testID={`${testID}.empty`} />
      </Card>
    ) : (
      children(q.data)
    );
  } else if (q.loading) {
    body = (
      <View style={styles.gap} testID={`${testID}.loading`}>
        <Skeleton height={180} radius={10} />
        <Skeleton height={180} radius={10} />
      </View>
    );
  } else {
    body = (
      <Card>
        <ErrorState
          title={errorTitle}
          message={q.error}
          onRetry={q.retry}
          testID={`${testID}.error`}
        />
      </Card>
    );
  }
  return <View testID={testID}>{body}</View>;
}

const useStyles = makeStyles(() => ({ gap: { gap: 18 } }));
