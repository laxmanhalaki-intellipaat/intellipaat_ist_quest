import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Bell, MessageSquare, type LucideIcon } from 'lucide-react-native';
import { Image, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { selectUser } from '@features/auth';
import { selectUnreadMentorCount } from '@features/mentor';
import { selectUnreadNotifications } from '@features/notifications';
import { selectHasUnreadMentorNote } from '@features/today';
import { useAppSelector } from '@store';
import { makeStyles, useTheme } from '@theme';
import { Avatar, Text, Touchable } from '@ui';

const logo = require('@assets/images/logo_login.png');

/**
 * Top bar on every tab (prototype `.top` at phone width: 70 tall, 44×40 bordered
 * icon buttons, r10): IST logo · Ask mentor · notifications · avatar (account menu).
 * With `title` (Learn and Compete, from their Figma): the page title in place of the logo,
 * 56 tall, icons without borders.
 */
export function AppHeader({ title }: { title?: string }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const user = useAppSelector(selectUser);
  const mentorNote = useAppSelector(selectHasUnreadMentorNote);
  const mentorThreads = useAppSelector(selectUnreadMentorCount);
  const mentorUnread = mentorNote || mentorThreads > 0;
  const notifUnread = useAppSelector(selectUnreadNotifications) > 0;

  return (
    <View
      style={[
        styles.bar,
        title ? styles.barTitle : null,
        { paddingTop: insets.top + (title ? 8 : 15) },
      ]}
      testID="header"
    >
      {title ? (
        <Text
          variant="title"
          accessibilityRole="header"
          style={styles.flex}
          testID="header.title"
        >
          {title}
        </Text>
      ) : (
        <>
          <Image
            source={logo}
            style={styles.logo}
            resizeMode="contain"
            accessibilityRole="image"
            accessibilityLabel="IntelliPaat School of Technology, IST Quest"
          />
          <View style={styles.flex} />
        </>
      )}
      <HeaderIcon
        icon={MessageSquare}
        label={mentorUnread ? 'Ask your mentor, new reply' : 'Ask your mentor'}
        dot={mentorUnread}
        plain={!!title}
        onPress={() => navigation.navigate('Mentor')}
        testID="header.mentor"
      />
      <HeaderIcon
        icon={Bell}
        label={notifUnread ? 'Notifications, unread' : 'Notifications'}
        dot={notifUnread}
        plain={!!title}
        onPress={() => navigation.navigate('Notifications')}
        testID="header.notifications"
      />
      <Avatar
        name={user?.name}
        initials={user?.initials}
        size={30}
        onPress={() => navigation.navigate('Account')}
        testID="header.avatar"
      />
    </View>
  );
}

type IconProps = {
  icon: LucideIcon;
  label: string;
  dot?: boolean;
  /** no border */
  plain?: boolean;
  onPress: () => void;
  testID: string;
};

function HeaderIcon({
  icon: Icon,
  label,
  dot,
  plain,
  onPress,
  testID,
}: IconProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.icon, plain && styles.iconPlain]}
      testID={testID}
    >
      <Icon size={20} color={colors.textPrimary} />
      {dot ? <View style={styles.dot} /> : null}
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    paddingHorizontal: 16,
    paddingBottom: 15,
    backgroundColor: t.colors.surface,
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.border,
  },
  barTitle: { paddingBottom: 8 },
  logo: { width: 112, height: 32 },
  flex: { flex: 1 },
  icon: {
    width: 44,
    height: 40,
    borderRadius: 10,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  iconPlain: { borderWidth: 0 },
  dot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: t.colors.primary,
  },
}));
