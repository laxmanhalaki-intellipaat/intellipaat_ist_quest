import React, { useCallback, useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ChevronRight, X } from 'lucide-react-native';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { typography } from '@theme';
import {
  ErrorState,
  Screen,
  Skeleton,
  Text,
  Touchable,
  useDevScroll,
} from '@ui';
import { P, S, T } from '../../components/proto/proto';
import { useNotificationNavigation } from '../../hooks/useNotificationNavigation';
import type { AppNotification } from '../../models/notifications.types';
import {
  fetchNotifications,
  readAllNotifications,
  readNotification,
  selectNotifications,
  selectUnreadNotifications,
} from '../../store/notifications.slice';

/** Header bell (prototype A.notif dialog, as a screen). */
export function NotificationsScreen() {
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const go = useNotificationNavigation();
  const { status, items, error } = useAppSelector(selectNotifications);
  const unread = useAppSelector(selectUnreadNotifications);
  const [refreshing, setRefreshing] = useState(false);
  const devScroll = useDevScroll();

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await dispatch(fetchNotifications({ force: true }));
    setRefreshing(false);
  }, [dispatch]);

  const open = (n: AppNotification) => {
    if (n.unread) dispatch(readNotification(n.id));
    go(n.target);
  };

  const loaded = status === 'succeeded';
  let list;
  if (!loaded && status !== 'failed') {
    list = (
      <View style={styles.skeletons} testID="notifications.loading">
        <Skeleton height={48} />
        <Skeleton height={48} />
        <Skeleton height={48} />
      </View>
    );
  } else if (status === 'failed') {
    list = (
      <ErrorState
        title="Couldn't load notifications"
        message={error ?? 'Check your connection and try again.'}
        onRetry={() => dispatch(fetchNotifications({ force: true }))}
        testID="notifications.error"
      />
    );
  } else if (items.length === 0) {
    list = (
      <Text style={[T.sm, T.mut, styles.empty]} testID="notifications.empty">
        You're all caught up.
      </Text>
    );
  } else {
    list = items.map((n, i) => (
      <Touchable
        key={n.id}
        onPress={() => open(n)}
        accessibilityLabel={`${n.unread ? 'Unread. ' : ''}${n.title}, ${
          n.time
        }`}
        style={[S.lrow, i > 0 && S.listDivider]}
        testID={`notifications.item.${n.id}`}
      >
        <View style={S.flex}>
          <Text style={T.itemTitle}>{n.title}</Text>
          <Text style={[T.xs, T.mut]}>{n.time}</Text>
        </View>
        {n.unread ? (
          <View
            style={styles.udot}
            testID={`notifications.item.${n.id}.unread`}
          />
        ) : null}
        <ChevronRight size={20} color={P.ink} />
      </Touchable>
    ));
  }

  return (
    <Screen
      edges={['top']}
      scroll={false}
      contentStyle={styles.screen}
      topBar={
        <View style={[S.row, S.flex]}>
          <Text style={[T.h2, S.flex]} accessibilityRole="header">
            Notifications
          </Text>
          {unread > 0 ? (
            <Touchable
              onPress={() => dispatch(readAllNotifications())}
              style={styles.markAll}
              testID="notifications.markAll"
            >
              <Text style={styles.link}>Mark all read</Text>
            </Touchable>
          ) : null}
          <Touchable
            onPress={navigation.goBack}
            accessibilityLabel="Close"
            style={styles.x}
            testID="notifications.close"
          >
            <X size={18} color={P.ink} />
          </Touchable>
        </View>
      }
      testID="notifications.screen"
    >
      <ScrollView
        key={loaded ? 'ready' : 'loading'}
        {...devScroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          loaded ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={P.or}
              colors={[P.or]}
            />
          ) : undefined
        }
      >
        <View style={[S.card, S.pad]}>
          <Text style={[T.xs, T.mut, styles.note]}>
            Also shown in your IST LMS notification centre.
          </Text>
          <View>{list}</View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 0, paddingVertical: 0, gap: 0 },
  content: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 48 },
  note: { marginTop: 4, marginBottom: 8 },
  x: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: P.line,
    backgroundColor: P.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markAll: { marginRight: 12 },
  link: { ...typography.button, color: P.pu },
  udot: { width: 10, height: 10, borderRadius: 5, backgroundColor: P.or },
  skeletons: { gap: 12, paddingVertical: 8 },
  empty: { paddingVertical: 24, textAlign: 'center' },
});
