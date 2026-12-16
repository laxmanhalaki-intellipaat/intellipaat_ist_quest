import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  ClipboardCheck,
  GitPullRequest,
  Info,
  KeyRound,
  LogOut,
  MessageSquare,
  ReceiptIndianRupee,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react-native';
import { Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_NAME } from '@config/constants';
import { getAppInfo } from '@features/appStatus';
import { LMS_PAGES, openLms } from '@services/links/openLms';
import { useAppSelector } from '@store/hooks';
import { makeStyles, useTheme } from '@theme';
import {
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  HeaderBar,
  Screen,
  Skeleton,
  Text,
  Touchable,
} from '@ui';
import { MenuRow } from '../../components/MenuRow';
import { ProfileHeader } from '../../components/ProfileHeader';
import { useAccount } from '../../hooks/useAccount';

/**
 * Account (opened from the avatar on every tab): profile card, shortcuts
 * (Passport, Assessments, Programs, My mentor), settings, help, and
 * "Back to IST LMS" (signs out of IST Quest on this device).
 */
export function AccountScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const a = useAccount();
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  // Leaderboard alias as the server last sent it (loaded by the leaderboard)
  const privacy = useAppSelector(s => s.progress.privacy);
  const aliasOn = !!privacy?.alias || privacy?.aliasStatus === 'pending';
  const openBoard = () =>
    navigation.navigate('Main', {
      screen: 'ProgressTab',
      params: { tab: 'board' },
    });

  let body;
  if (a.loading) {
    body = (
      <>
        <Skeleton height={96} radius={16} testID="account.loading" />
        <Skeleton height={290} radius={16} />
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
    body = (
      <>
        <ProfileHeader
          student={x.student}
          onPress={() => navigation.navigate('Profile')}
        />
        <Card clip>
          <MenuRow
            icon={ShieldCheck}
            title="My IST Passport"
            onPress={() => navigation.navigate('Passport')}
            testID="account.row.passport"
          />
          <MenuRow
            icon={ClipboardCheck}
            title="Assessments"
            divider
            onPress={() =>
              navigation.navigate('Main', {
                screen: 'LearnTab',
                params: { screen: 'Assessments' },
              })
            }
            testID="account.row.assessments"
          />
          <MenuRow
            icon={GitPullRequest}
            title="Programs"
            divider
            onPress={() =>
              navigation.navigate('Main', {
                screen: 'CompeteTab',
                params: { screen: 'Programs' },
              })
            }
            testID="account.row.programs"
          />
          <MenuRow
            icon={MessageSquare}
            title="My mentor"
            divider
            onPress={() => navigation.navigate('Mentor')}
            testID="account.row.mentor"
          />
        </Card>

        <Text variant="title" accessibilityRole="header" style={styles.h}>
          Settings
        </Text>
        <Card clip>
          <Touchable
            onPress={openBoard}
            accessibilityRole={privacy ? 'switch' : 'button'}
            accessibilityState={privacy ? { checked: aliasOn } : undefined}
            accessibilityLabel="Use an alias on leaderboards"
            accessibilityHint="Opens the leaderboard, where you set your alias"
            style={styles.toggleRow}
            testID="account.row.alias"
          >
            <Text variant="bodyLarge" style={styles.flex}>
              Use an alias on leaderboards
            </Text>
            {privacy ? (
              // the alias needs a name and staff approval: set it on the leaderboard
              <View pointerEvents="none">
                <Switch
                  value={aliasOn}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.surface}
                />
              </View>
            ) : null}
          </Touchable>
        </Card>

        <Card clip>
          <MenuRow
            icon={Info}
            title="Help and fair-play rules"
            onPress={() => openLms(LMS_PAGES.help)}
            testID="account.row.support"
          />
          <MenuRow
            icon={ReceiptIndianRupee}
            title="Fees and dues"
            badge={x.feeDue ? `${x.feeDue.amountLabel} due` : undefined}
            divider
            onPress={() => openLms(LMS_PAGES.fees)}
            testID="account.row.fees"
          />
          <MenuRow
            icon={KeyRound}
            title="Change password"
            divider
            onPress={() => navigation.navigate('ChangePassword')}
            testID="account.row.password"
          />
          <MenuRow
            icon={RotateCcw}
            title="Replay the welcome tour"
            divider
            onPress={() => navigation.navigate('WelcomeTour')}
            testID="account.row.tour"
          />
        </Card>
      </>
    );
  }

  return (
    <Screen
      testID="account.screen"
      header={
        <HeaderBar
          variant="page"
          title="Account"
          onBack={navigation.goBack}
          testID="account.header"
        />
      }
      refreshing={a.refreshing}
      onRefresh={a.refresh}
      contentStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
    >
      {body}
      <Button
        label="Back to IST LMS"
        icon={LogOut}
        variant="dangerOutline"
        loading={a.loggingOut}
        onPress={() => setConfirmingLogout(true)}
        style={styles.logout}
        testID="account.logout"
      />
      <Text variant="body" color="textSecondary" style={styles.version}>
        {APP_NAME} · version {getAppInfo().version}
      </Text>
      <ConfirmDialog
        visible={confirmingLogout}
        icon={LogOut}
        tone="danger"
        title="Go back to IST LMS?"
        message="This signs you out of IST Quest on this device. Your plan, progress and drafts are kept, and you can open Quest again from the LMS."
        confirmLabel="Sign out"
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
  content: { gap: t.space.lg, paddingTop: t.space.lg },
  h: { marginTop: t.space.sm, marginBottom: -t.space.xs },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    minHeight: 64,
    paddingHorizontal: t.layout.cardPaddingX,
    paddingVertical: t.space.md,
  },
  flex: { flex: 1 },
  logout: { marginTop: t.space.xs },
  version: { textAlign: 'center' },
}));
