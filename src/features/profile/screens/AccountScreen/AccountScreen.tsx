import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, LogIn } from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_NAME } from '@config/constants';
import { getAppInfo } from '@features/appStatus';
import { LMS_PAGES, openLms } from '@services/links/openLms';
import { makeStyles, sizes } from '@theme';
import {
  Card,
  ConfirmDialog,
  ErrorState,
  IconButton,
  Screen,
  Skeleton,
  Text,
} from '@ui';
import { LogoutButton } from '../../components/LogoutButton';
import { ProfileHeader } from '../../components/ProfileHeader';
import { SettingsRow } from '../../components/SettingsRow';
import { useAccount } from '../../hooks/useAccount';

type Row = {
  key: string;
  title: string;
  subtitle: string;
  badge?: string;
  onPress: () => void;
};

/**
 * Account menu (prototype avatar dropdown), opened from the avatar on every tab:
 * My Passport, My Profile and Change Password in Quest; Fees and help open the IST LMS.
 */
export function AccountScreen() {
  const styles = useStyles();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const a = useAccount();
  const openProfile = () => navigation.navigate('Profile');
  const [confirmingLogout, setConfirmingLogout] = useState(false);

  let body;
  if (a.loading) {
    body = (
      <>
        <Skeleton height={100} radius={16} testID="account.loading" />
        <Skeleton height={330} radius={16} />
      </>
    );
  } else if (a.failed || !a.account) {
    body = (
      <Card>
        <ErrorState
          title="Couldn't load your account"
          message={a.error}
          onRetry={a.retry}
          testID="account.error"
        />
      </Card>
    );
  } else {
    const x = a.account;
    const rows: Row[] = [
      {
        key: 'passport',
        title: 'My Passport',
        subtitle: 'Your verified record',
        onPress: () => navigation.navigate('Passport'),
      },
      {
        key: 'profile',
        title: 'My Profile',
        subtitle: 'Personal & academic details',
        onPress: openProfile,
      },
      {
        key: 'fees',
        title: 'Fees & Dues',
        subtitle: 'Opens in IST LMS',
        badge: x.feeDue ? `${x.feeDue.amountLabel} due` : undefined,
        onPress: () => openLms(LMS_PAGES.fees),
      },
      {
        key: 'password',
        title: 'Change Password',
        subtitle: x.passwordLabel,
        onPress: () => navigation.navigate('ChangePassword'),
      },
      {
        key: 'support',
        title: 'Help & Support',
        subtitle: 'Opens in IST LMS',
        onPress: () => openLms(LMS_PAGES.help),
      },
    ];
    body = (
      <>
        <ProfileHeader student={x.student} onPress={openProfile} />
        <Text variant="overline" color="textMuted" style={styles.section}>
          Account
        </Text>
        <Card clip style={styles.tightTop}>
          {rows.map((r, i) => (
            <SettingsRow
              key={r.key}
              title={r.title}
              subtitle={r.subtitle}
              badge={r.badge}
              divider={i > 0}
              onPress={r.onPress}
              testID={`account.row.${r.key}`}
            />
          ))}
        </Card>
      </>
    );
  }

  return (
    <Screen
      testID="account.screen"
      header={
        <View style={styles.header}>
          <IconButton
            icon={ChevronLeft}
            size={sizes.headerButton}
            onPress={navigation.goBack}
            accessibilityLabel="Go back"
            testID="account.back"
          />
          <Text variant="display" accessibilityRole="header">
            Account
          </Text>
        </View>
      }
      refreshing={a.refreshing}
      onRefresh={a.refresh}
      contentStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
    >
      {body}
      <View style={styles.logout}>
        <LogoutButton
          onPress={() => setConfirmingLogout(true)}
          busy={a.loggingOut}
        />
      </View>
      <Text variant="caption" color="textMuted" style={styles.version}>
        {APP_NAME} · v{getAppInfo().version}
      </Text>
      <ConfirmDialog
        visible={confirmingLogout}
        icon={LogIn}
        iconMirrored // the design's arrow points out of the door, to the left
        tone="danger"
        title="Log out?"
        message="You'll need to sign in again to see your plan, progress and drafts on this device."
        confirmLabel="Log out"
        // RootNavigator shows SignIn as soon as the session is cleared
        onConfirm={a.signOut}
        onCancel={() => setConfirmingLogout(false)}
        loading={a.loggingOut}
        testID="account.logoutDialog"
      />
    </Screen>
  );
}

const useStyles = makeStyles(t => ({
  header: {
    gap: t.space.lg,
    paddingHorizontal: t.layout.screenPaddingX,
    paddingTop: t.space.sm,
    paddingBottom: t.space.lg,
  },
  content: { gap: t.space.lg, paddingTop: t.space.lg + 2 },
  section: {
    marginTop: t.space.sm,
    marginBottom: -t.space.sm,
  },
  tightTop: { marginTop: 0 },
  logout: { marginTop: t.space.xs },
  version: { textAlign: 'center' },
}));
